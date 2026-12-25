-- Locorent: Tagesdetails im Admin-Bereich (Klick auf einen Balken im Besucher-Diagramm)
-- Einmal im Supabase SQL-Editor ausführen (nach supabase-statistik.sql). Kann gefahrlos mehrfach ausgeführt werden.

create or replace function public.admin_stats_day(p_day date)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  d   date := coalesce(p_day, (now() at time zone 'Europe/Berlin')::date);
  t0  timestamptz := d::timestamp at time zone 'Europe/Berlin';
  t1  timestamptz := (d + 1)::timestamp at time zone 'Europe/Berlin';
  res jsonb;
  su  jsonb := '{"summe": 0, "ohne": 0, "top": []}'::jsonb;
begin
  if not coalesce(public.is_admin(), false) then raise exception 'LOCORENT_ADMIN'; end if;
  select jsonb_build_object(
    'day', d,
    'entries', (select coalesce(sum(entries), 0) from public.stats_daily where day = d),
    'views', (select coalesce(sum(views), 0) from public.stats_daily where day = d),
    'mobil', (select coalesce(sum(entries) filter (where device = 'mobil'), 0) from public.stats_daily where day = d),
    'desktop', (select coalesce(sum(entries) filter (where device = 'desktop'), 0) from public.stats_daily where day = d),
    'quellen', (select coalesce(jsonb_agg(q order by q.entries desc), '[]'::jsonb) from (
                  select source, sum(entries)::int as entries from public.stats_daily
                  where day = d and source <> 'intern' group by source having sum(entries) > 0) q),
    'seiten', (select coalesce(jsonb_agg(q order by q.views desc), '[]'::jsonb) from (
                 select path, sum(views)::int as views from public.stats_daily
                 where day = d group by path order by 2 desc limit 8) q),
    'mitglieder', (select count(*) from auth.users where created_at >= t0 and created_at < t1),
    'inserate', (select coalesce(jsonb_agg(x order by x.created_at), '[]'::jsonb) from (
                   select l.id, l.title, l.created_at, p.name as anbieter
                   from public.listings l left join public.profiles p on p.id = l.user_id
                   where l.created_at >= t0 and l.created_at < t1 order by l.created_at limit 20) x),
    'inserate_n', (select count(*) from public.listings where created_at >= t0 and created_at < t1),
    'buchungen', (select count(*) from public.bookings where created_at >= t0 and created_at < t1),
    'nachrichten', (select count(*) from public.messages where created_at >= t0 and created_at < t1)
  ) into res;
  -- Suchen (nur wenn das Suchprotokoll eingerichtet ist)
  if to_regclass('public.search_log') is not null then
    execute $q$
      select jsonb_build_object(
        'summe', (select count(*) from public.search_log where created_at >= $1 and created_at < $2),
        'ohne', (select count(*) from public.search_log where created_at >= $1 and created_at < $2 and results = 0),
        'top', (select coalesce(jsonb_agg(x order by x.n desc), '[]'::jsonb) from (
                  select q, count(*)::int as n, count(*) filter (where results = 0)::int as ohne
                  from public.search_log where created_at >= $1 and created_at < $2 and q is not null
                  group by q order by 2 desc limit 8) x))
    $q$ into su using t0, t1;
  end if;
  return (res || jsonb_build_object('suchen', su))::json;
end;
$$;
revoke all on function public.admin_stats_day(date) from public, anon;
grant execute on function public.admin_stats_day(date) to authenticated;
