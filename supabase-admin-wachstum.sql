-- Locorent: Admin-Werkzeuge fürs Wachstum
--   1. Suchen ohne Treffer und Angebot gegen Nachfrage (zählt Suchbegriffe mit, ohne Daten zur Person)
--   2. Alle Inserate durchsuchen und filtern
--   3. Plattform-Gesundheit (Antwortquote und Antwortzeit der Vermieter)
--   4. Wachstumskurve und Weg der neuen Mitglieder
-- Einmal im Supabase SQL-Editor ausführen (nach supabase-meldungen.sql, supabase-statistik.sql und supabase-buchungen.sql).
-- Kann gefahrlos mehrfach ausgeführt werden.

-- ============ 1. Suchprotokoll ============
-- Gespeichert werden nur Suchbegriff, Ort, Kategorie und Trefferzahl. Kein Konto, keine IP. Nach 180 Tagen gelöscht.
create table if not exists public.search_log (
  id         bigserial primary key,
  q          text,
  city       text,
  category   text,
  results    integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists search_log_time on public.search_log (created_at desc);
alter table public.search_log enable row level security;
revoke all on public.search_log from anon, authenticated;

create or replace function public.log_search(p_q text, p_city text, p_cat text, p_results integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  q text := nullif(left(lower(btrim(regexp_replace(coalesce(p_q, ''), '\s+', ' ', 'g'))), 60), '');
  c text := nullif(left(btrim(split_part(coalesce(p_city, ''), ',', 1)), 60), '');
  k text := nullif(left(btrim(coalesce(p_cat, '')), 60), '');
begin
  if q is null and k is null then return; end if;            -- nur ein Ort ist nicht aussagekräftig
  if q is not null and char_length(q) < 2 then return; end if;
  -- Schutz gegen Fluten: höchstens 3000 Einträge pro Stunde
  if (select count(*) from public.search_log where created_at > now() - interval '1 hour') > 3000 then return; end if;
  insert into public.search_log (q, city, category, results)
  values (q, c, k, greatest(0, least(coalesce(p_results, 0), 100000)));
  if random() < 0.01 then delete from public.search_log where created_at < now() - interval '180 days'; end if;
end;
$$;
revoke all on function public.log_search(text, text, text, integer) from public;
grant execute on function public.log_search(text, text, text, integer) to anon, authenticated;

create or replace function public.admin_search_gaps(p_days integer default 30)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
  res json;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'LOCORENT_ADMIN'; end if;
  with s as (select * from public.search_log where created_at >= since),
  l as (select split_part(coalesce(city, ''), ',', 1) as city, category from public.listings where coalesce(is_available, true)),
  w as (select split_part(coalesce(to_jsonb(x)->>'city', ''), ',', 1) as city, to_jsonb(x)->>'category' as category
        from public.wanted_requests x
        where coalesce(to_jsonb(x)->>'status', 'offen') = 'offen'
          and coalesce((to_jsonb(x)->>'expires_at')::timestamptz, now() + interval '1 day') > now())
  select json_build_object(
    'summe', (select count(*) from s),
    'ohne', (select count(*) from s where results = 0),
    'leer', (select coalesce(json_agg(x order by x.n desc, x.zuletzt desc), '[]'::json) from (
               select q, category, city, count(*)::int as n, max(created_at) as zuletzt
               from s where results = 0 group by q, category, city order by 4 desc, 5 desc limit 40) x),
    'top', (select coalesce(json_agg(x order by x.n desc), '[]'::json) from (
              select coalesce(q, '') as q, count(*)::int as n, round(avg(results))::int as treffer,
                     count(*) filter (where results = 0)::int as ohne
              from s where q is not null group by q order by 2 desc limit 20) x),
    'staedte', (select coalesce(json_agg(x order by x.suchen desc), '[]'::json) from (
                  select c.city,
                         (select count(*) from s where lower(s.city) = lower(c.city))::int as suchen,
                         (select count(*) from s where lower(s.city) = lower(c.city) and s.results = 0)::int as ohne,
                         (select count(*) from l where lower(btrim(l.city)) = lower(c.city))::int as inserate,
                         (select count(*) from w where lower(btrim(w.city)) = lower(c.city))::int as gesuche
                  from (select distinct btrim(city) as city from s where city is not null and btrim(city) <> '') c
                  order by 2 desc limit 15) x),
    'kategorien', (select coalesce(json_agg(x order by x.suchen desc, x.gesuche desc), '[]'::json) from (
                     select k.category,
                            (select count(*) from s where s.category = k.category)::int as suchen,
                            (select count(*) from s where s.category = k.category and s.results = 0)::int as ohne,
                            (select count(*) from l where l.category = k.category)::int as inserate,
                            (select count(*) from w where w.category = k.category)::int as gesuche
                     from (select category from s where category is not null
                           union select category from w where category is not null
                           union select category from l where category is not null) k) x),
    'gesuche', (select coalesce(json_agg(x order by x.created_at desc), '[]'::json) from (
                  select id, to_jsonb(g)->>'title' as title, to_jsonb(g)->>'city' as city, to_jsonb(g)->>'category' as category, created_at
                  from public.wanted_requests g
                  where coalesce(to_jsonb(g)->>'status', 'offen') = 'offen'
                    and coalesce((to_jsonb(g)->>'expires_at')::timestamptz, now() + interval '1 day') > now()
                  order by created_at desc limit 15) x)
  ) into res;
  return res;
end;
$$;

-- ============ 2. Alle Inserate ============
-- Hilfsfunktion: Aufrufe lesen, auch wenn die Spalte „views“ (noch) fehlt
create or replace function public.locorent_views(j jsonb)
returns integer language sql immutable as $$
  select case when j->>'views' ~ '^[0-9]+$' then (j->>'views')::int else 0 end
$$;

create or replace function public.admin_listings(p_filter text default 'alle', p_q text default null, p_limit integer default 50, p_offset integer default 0)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  f text := coalesce(p_filter, 'alle');
  q text := nullif(btrim(coalesce(p_q, '')), '');
  lim int := least(greatest(coalesce(p_limit, 50), 1), 200);
  res json;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'LOCORENT_ADMIN'; end if;
  with base as (
    select l.id, l.title, l.city, l.category, l.price_per_day, coalesce(l.is_available, true) as aktiv, l.created_at, l.user_id,
           coalesce(array_length(l.image_urls, 1), 0) as fotos,
           (case when l.image_urls is not null and array_length(l.image_urls, 1) > 0 then l.image_urls[1] end) as bild,
           coalesce(locorent_views(to_jsonb(l)), 0) as aufrufe,
           p.name as anbieter,
           (select count(*) from public.contact_requests c where c.topic = 'melden' and c.listing_ref = l.id::text and coalesce(c.status, 'offen') = 'offen')::int as meldungen
    from public.listings l
    left join public.profiles p on p.id = l.user_id
  ), flt as (
    select * from base
    where (f = 'alle'
        or (f = 'ohne_foto' and fotos = 0)
        or (f = 'nie' and aufrufe = 0 and created_at < now() - interval '7 days')
        or (f = 'gemeldet' and meldungen > 0)
        or (f = 'pausiert' and not aktiv)
        or (f = 'alt' and created_at < now() - interval '90 days'))
      and (q is null or title ilike '%' || q || '%' or city ilike '%' || q || '%' or anbieter ilike '%' || q || '%' or id::text = q)
  )
  select json_build_object(
    'gesamt', (select count(*) from flt),
    'zahlen', (select json_build_object(
                 'alle', count(*),
                 'ohne_foto', count(*) filter (where fotos = 0),
                 'nie', count(*) filter (where aufrufe = 0 and created_at < now() - interval '7 days'),
                 'gemeldet', count(*) filter (where meldungen > 0),
                 'pausiert', count(*) filter (where not aktiv),
                 'alt', count(*) filter (where created_at < now() - interval '90 days')) from base),
    'rows', (select coalesce(json_agg(x), '[]'::json) from (select * from flt order by created_at desc limit lim offset greatest(coalesce(p_offset, 0), 0)) x)
  ) into res;
  return res;
end;
$$;

-- ============ 3. Plattform-Gesundheit ============
create or replace function public.admin_health(p_days integer default 30)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
  res json;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'LOCORENT_ADMIN'; end if;
  with b as (
    select bk.*, (select min(m.created_at) from public.messages m
                  where m.listing_id = bk.listing_id and m.sender_id = bk.owner_id and m.receiver_id = bk.renter_id
                    and m.created_at > bk.created_at) as antwort
    from public.bookings bk
    where bk.created_at >= since
  ), b2 as (
    -- vom Mieter zurückgezogene Anfragen ohne Antwort zählen nicht
    select * from b where not (status = 'storniert' and antwort is null)
  ), c0 as (
    select distinct on (m.listing_id, least(m.sender_id, m.receiver_id), greatest(m.sender_id, m.receiver_id))
           m.listing_id, m.sender_id, m.receiver_id, m.created_at, l.user_id as owner
    from public.messages m
    join public.listings l on l.id = m.listing_id
    where m.created_at >= since and m.sender_id <> l.user_id and m.receiver_id = l.user_id
    order by m.listing_id, least(m.sender_id, m.receiver_id), greatest(m.sender_id, m.receiver_id), m.created_at
  ), c as (
    select c0.*, exists (select 1 from public.messages r where r.listing_id = c0.listing_id and r.sender_id = c0.receiver_id
                         and r.receiver_id = c0.sender_id and r.created_at > c0.created_at
                         and r.created_at <= c0.created_at + interval '24 hours') as antwort24
    from c0 where c0.created_at < now() - interval '24 hours' or exists (
      select 1 from public.messages r where r.listing_id = c0.listing_id and r.sender_id = c0.receiver_id and r.receiver_id = c0.sender_id and r.created_at > c0.created_at)
  )
  select json_build_object(
    'anfragen', (select count(*) from b2),
    'beantwortet', (select count(*) from b2 where antwort is not null or status in ('bestaetigt', 'abgelehnt', 'uebergeben', 'zurueckgegeben')),
    'angenommen', (select count(*) from b2 where status in ('bestaetigt', 'uebergeben', 'zurueckgegeben')),
    'abgelehnt', (select count(*) from b2 where status = 'abgelehnt'),
    'median_std', (select round((percentile_cont(0.5) within group (order by extract(epoch from antwort - created_at) / 3600))::numeric, 1) from b2 where antwort is not null),
    'offen48', (select count(*) from public.bookings where status = 'angefragt' and created_at < now() - interval '48 hours' and date_to >= current_date),
    'chats', (select count(*) from c),
    'chats24', (select count(*) from c where antwort24),
    'liegen', (select coalesce(json_agg(x order by x.n desc, x.seit), '[]'::json) from (
                 select bk.owner_id as id, p.name, count(*)::int as n, min(bk.created_at) as seit,
                        string_agg(distinct bk.listing_title, ', ') as titel
                 from public.bookings bk left join public.profiles p on p.id = bk.owner_id
                 where bk.status = 'angefragt' and bk.created_at < now() - interval '24 hours' and bk.date_to >= current_date
                 group by bk.owner_id, p.name order by 3 desc, 4 limit 20) x),
    'still', (select coalesce(json_agg(x order by x.quote, x.chats desc), '[]'::json) from (
                select c.owner as id, p.name, count(*)::int as chats, count(*) filter (where antwort24)::int as antworten,
                       round(100.0 * count(*) filter (where antwort24) / count(*))::int as quote
                from c left join public.profiles p on p.id = c.owner
                group by c.owner, p.name
                having count(*) >= 2 and count(*) filter (where antwort24) * 2 < count(*)
                order by 5, 3 desc limit 20) x)
  ) into res;
  return res;
end;
$$;

-- ============ 4. Wachstum ============
create or replace function public.admin_growth(p_weeks integer default 12)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  n int := least(greatest(coalesce(p_weeks, 12), 4), 104);
  w0 timestamptz := date_trunc('week', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin' - make_interval(weeks => n - 1);
  d30 timestamptz := now() - interval '30 days';
  res json;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'LOCORENT_ADMIN'; end if;
  select json_build_object(
    'wochen', (select json_agg(json_build_object(
                  'woche', (g.w at time zone 'Europe/Berlin')::date,
                  'mitglieder', (select count(*) from auth.users u where u.created_at >= g.w and u.created_at < g.w + interval '1 week'),
                  'inserate', (select count(*) from public.listings l where l.created_at >= g.w and l.created_at < g.w + interval '1 week'),
                  'anfragen', (select count(*) from public.bookings b where b.created_at >= g.w and b.created_at < g.w + interval '1 week'),
                  'buchungen', (select count(*) from public.bookings b where b.created_at >= g.w and b.created_at < g.w + interval '1 week'
                                and b.status in ('bestaetigt', 'uebergeben', 'zurueckgegeben'))) order by g.w)
               from generate_series(w0, now(), interval '1 week') g(w)),
    'gesamt', json_build_object(
                'mitglieder', (select count(*) from auth.users),
                'inserate', (select count(*) from public.listings),
                'aktiv', (select count(*) from public.listings where coalesce(is_available, true)),
                'anbieter', (select count(distinct user_id) from public.listings),
                'mieten', (select count(*) from public.bookings where status = 'zurueckgegeben'),
                'buchungen', (select count(*) from public.bookings where status in ('bestaetigt', 'uebergeben', 'zurueckgegeben'))),
    'weg', json_build_object(
                'besucher', (select coalesce(sum(entries), 0) from public.stats_daily where day >= (d30 at time zone 'Europe/Berlin')::date),
                'registriert', (select count(*) from auth.users where created_at >= d30),
                'aktiv', (select count(*) from auth.users u where u.created_at >= d30 and (
                            exists (select 1 from public.listings l where l.user_id = u.id)
                            or exists (select 1 from public.messages m where m.sender_id = u.id)
                            or exists (select 1 from public.bookings b where b.renter_id = u.id))),
                'inserat', (select count(*) from auth.users u where u.created_at >= d30 and exists (select 1 from public.listings l where l.user_id = u.id)),
                'anfrage', (select count(*) from auth.users u where u.created_at >= d30 and (
                            exists (select 1 from public.bookings b where b.renter_id = u.id)
                            or exists (select 1 from public.messages m join public.listings l on l.id = m.listing_id where m.sender_id = u.id and l.user_id <> u.id))),
                'gebucht', (select count(*) from auth.users u where u.created_at >= d30 and exists (
                            select 1 from public.bookings b where (b.renter_id = u.id or b.owner_id = u.id)
                            and b.status in ('bestaetigt', 'uebergeben', 'zurueckgegeben'))))
  ) into res;
  return res;
end;
$$;

revoke all on function public.admin_search_gaps(integer) from public, anon;
revoke all on function public.admin_listings(text, text, integer, integer) from public, anon;
revoke all on function public.admin_health(integer) from public, anon;
revoke all on function public.admin_growth(integer) from public, anon;
grant execute on function public.admin_search_gaps(integer) to authenticated;
grant execute on function public.admin_listings(text, text, integer, integer) to authenticated;
grant execute on function public.admin_health(integer) to authenticated;
grant execute on function public.admin_growth(integer) to authenticated;
