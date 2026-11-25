-- 0003: juegos gratis (promociones temporales) alimentados por la ingesta en servidor.
-- ATENCION: se ejecuta contra produccion. Revisar antes de aplicar.
-- Idempotente y NO destructiva: no hace drop de nada existente. Requiere 0002 (tabla stores).
--
-- ROLLBACK (manual; descomentar y ejecutar para deshacer esta migracion):
--   drop view if exists public.current_free_games;
--   drop table if exists public.free_games;

create table if not exists public.free_games (
  id             uuid primary key default gen_random_uuid(),
  store_id       text not null references stores(id),
  store_game_id  text not null,
  title          text not null,
  image_url      text,
  url            text not null,
  starts_at      timestamptz,
  ends_at        timestamptz,
  -- La ingesta lo actualiza en cada ejecucion; la vista oculta lo no visto en 48 h.
  last_seen_at   timestamptz not null default now(),
  unique (store_id, store_game_id)
);

-- Seguridad: RLS activado, lectura publica, sin politicas de escritura
-- (solo service_role, que se salta RLS, puede insertar/actualizar).
alter table public.free_games enable row level security;

drop policy if exists "lectura publica" on public.free_games;
create policy "lectura publica" on public.free_games for select to anon, authenticated using (true);

revoke all on public.free_games from anon, authenticated;
grant select on public.free_games to anon, authenticated;

-- Vista de lo que esta gratis AHORA. security_invoker: respeta RLS del usuario que consulta.
create or replace view public.current_free_games with (security_invoker = true) as
  select title, store_id as store, url, image_url, starts_at, ends_at
  from public.free_games
  where (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
    and last_seen_at > now() - interval '48 hours'
  order by ends_at asc nulls last;

-- Como en 0002: se parte de cero (Supabase concede permisos por defecto en objetos nuevos)
-- y solo se concede lectura.
revoke all on public.current_free_games from anon, authenticated;
grant select on public.current_free_games to anon, authenticated;
