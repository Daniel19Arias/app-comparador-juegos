-- 0006: novedades y proximos lanzamientos alimentados por la ingesta en servidor.
-- ATENCION: se ejecuta contra produccion. Idempotente y NO destructiva. Requiere 0002 (tabla stores).
--
-- ROLLBACK:
--   drop view if exists public.current_releases;
--   drop table if exists public.releases;

create table if not exists public.releases (
  id             uuid primary key default gen_random_uuid(),
  store_id       text not null references stores(id),
  store_game_id  text not null,
  title          text not null,
  image_url      text,
  url            text not null,
  kind           text not null check (kind in ('new', 'upcoming')),
  release_date   date,
  price          numeric,
  currency       text,
  discount_pct   int,
  last_seen_at   timestamptz not null default now(),
  unique (store_id, store_game_id, kind)
);

alter table public.releases enable row level security;

drop policy if exists "lectura publica" on public.releases;
create policy "lectura publica" on public.releases for select to anon, authenticated using (true);

revoke all on public.releases from anon, authenticated;
grant select on public.releases to anon, authenticated;

-- Solo lo visto en las ultimas 72 h (la ingesta es diaria): lo que sale de las listas de la tienda caduca solo.
create or replace view public.current_releases with (security_invoker = true) as
  select title, store_id as store, url, image_url, kind, release_date, price, currency, discount_pct
  from public.releases
  where last_seen_at > now() - interval '72 hours';

revoke all on public.current_releases from anon, authenticated;
grant select on public.current_releases to anon, authenticated;
