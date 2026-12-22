-- Locorent: Inserate-Import für Admins (Liste eines Verleihers mit einem Klick einspielen)
-- Einmal im Supabase SQL-Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.
-- Voraussetzung: SQL „Meldungen“ (is_admin), „Inserat-Details“ und „Vertrauen“ (Zahlungsarten) sind gelaufen.

do $$ begin
  if to_regprocedure('public.is_admin()') is null then raise exception 'Bitte zuerst das SQL „Meldungen“ ausführen.'; end if;
end $$;

create or replace function public.admin_import_listings(
  p_user uuid,
  p_location text,
  p_lat double precision,
  p_lon double precision,
  p_rows jsonb,
  p_active boolean default false
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  r jsonb;
  i int := 0;
  ok int := 0;
  fehler jsonb := '[]'::jsonb;
  v_seller text := 'privat';
  v_city text;
  v_title text; v_desc text; v_price numeric; v_cat text;
  new_id text;
begin
  if not public.is_admin() then raise exception 'LOCORENT_ADMIN'; end if;
  if p_user is null or not exists (select 1 from auth.users where id = p_user) then raise exception 'Konto nicht gefunden.'; end if;
  if coalesce(trim(p_location), '') = '' or p_lat is null or p_lon is null then raise exception 'Bitte einen Ort auswählen.'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 then raise exception 'Keine Zeilen zum Importieren.'; end if;
  if jsonb_array_length(p_rows) > 50 then raise exception 'Höchstens 50 Zeilen auf einmal.'; end if;

  -- Gewerblich oder privat aus dem Profil übernehmen (falls die Spalte existiert)
  begin
    execute 'select case when account_type = ''gewerblich'' then ''gewerblich'' else ''privat'' end from public.profiles where id = $1'
      into v_seller using p_user;
  exception when undefined_column then v_seller := 'privat';
  end;
  v_seller := coalesce(v_seller, 'privat');
  v_city := left(regexp_replace(trim(p_location), '\s*,\s*Deutschland\s*$', ''), 80);

  for r in select value from jsonb_array_elements(p_rows)
  loop
    i := i + 1;
    v_title := left(trim(coalesce(r->>'title', '')), 80);
    v_desc := left(trim(coalesce(r->>'description', '')), 500);
    v_cat := coalesce(nullif(trim(r->>'category'), ''), 'sonstiges');
    begin
      v_price := nullif(r->>'price_per_day', '')::numeric;
    exception when others then v_price := null;
    end;

    if length(v_title) < 5 then fehler := fehler || jsonb_build_object('zeile', i, 'grund', 'Titel zu kurz'); continue; end if;
    if v_price is null or v_price <= 0 or v_price > 99999.99 then fehler := fehler || jsonb_build_object('zeile', i, 'grund', 'Preis fehlt oder ungültig'); continue; end if;
    if length(v_desc) < 20 then fehler := fehler || jsonb_build_object('zeile', i, 'grund', 'Beschreibung zu kurz'); continue; end if;

    begin
      insert into public.listings
        (user_id, title, category, price_per_day, description, location, city, latitude, longitude,
         image_urls, is_available, seller_type, condition, deposit, delivery,
         price_weekend, price_week, new_price, brand_model, accessories, payment_methods, pickup_times, instruction)
      values
        (p_user, v_title, v_cat, round(v_price, 2), v_desc, left(trim(p_location), 80), v_city, p_lat, p_lon,
         '{}'::text[], coalesce(p_active, false), v_seller,
         case when r->>'condition' in ('neu', 'sehr_gut', 'gut', 'gebraucht') then r->>'condition' end,
         case when nullif(r->>'deposit', '')::numeric > 0 then round((r->>'deposit')::numeric, 2) end,
         coalesce((r->>'delivery')::boolean, false),
         case when nullif(r->>'price_weekend', '')::numeric > 0 then round((r->>'price_weekend')::numeric, 2) end,
         case when nullif(r->>'price_week', '')::numeric > 0 then round((r->>'price_week')::numeric, 2) end,
         case when nullif(r->>'new_price', '')::numeric > 0 then round((r->>'new_price')::numeric, 2) end,
         nullif(left(trim(coalesce(r->>'brand_model', '')), 60), ''),
         (select nullif(array_agg(left(trim(x), 40)) filter (where trim(x) <> ''), '{}') from jsonb_array_elements_text(coalesce(r->'accessories', '[]'::jsonb)) as x),
         (select nullif(array_agg(x) filter (where x in ('bar', 'paypal', 'ueberweisung', 'karte')), '{}') from jsonb_array_elements_text(coalesce(r->'payment_methods', '[]'::jsonb)) as x),
         (select nullif(array_agg(x) filter (where x in ('werktags_tag', 'werktags_abend', 'wochenende')), '{}') from jsonb_array_elements_text(coalesce(r->'pickup_times', '[]'::jsonb)) as x),
         case when (r->>'instruction')::boolean then true end)
      returning id::text into new_id;
      ok := ok + 1;
    exception
      when check_violation then
        fehler := fehler || jsonb_build_object('zeile', i, 'grund', 'Kategorie oder Wert nicht erlaubt');
      when others then
        fehler := fehler || jsonb_build_object('zeile', i, 'grund',
          case
            when sqlerrm like '%LIMIT_INSERATE%' then 'Konto ist voll (höchstens 10 Inserate)'
            when sqlerrm like '%LOCORENT_SPRACHE%' then 'Unerlaubte Wörter im Text'
            else left(sqlerrm, 120)
          end);
    end;
  end loop;

  -- Protokoll im Admin-Bereich (falls vorhanden)
  begin
    insert into public.admin_log (admin_id, action, detail)
    values (auth.uid(), 'import', left(format('%s Inserate für %s importiert, %s Zeilen übersprungen', ok, p_user, jsonb_array_length(fehler)), 500));
  exception when others then null;
  end;

  return json_build_object('importiert', ok, 'fehler', fehler);
end;
$$;

revoke all on function public.admin_import_listings(uuid, text, double precision, double precision, jsonb, boolean) from public, anon;
grant execute on function public.admin_import_listings(uuid, text, double precision, double precision, jsonb, boolean) to authenticated;

select 'Fertig: Inserate-Import ist eingerichtet' as ergebnis;
