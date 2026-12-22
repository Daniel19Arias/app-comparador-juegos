-- 0020: precio habitual (antes de la promocion) de los juegos gratis, para mostrar «antes 16,99 €».
-- ATENCION: se ejecuta contra produccion. Revisar antes de aplicar.
-- Aditiva e idempotente: solo AÑADE dos columnas NULABLES a free_games y reemplaza la vista añadiendo esas
-- columnas AL FINAL (create or replace view no permite reordenar ni quitar). No toca RLS ni permisos: la vista
-- conserva sus grants (solo lectura publica) y las columnas nuevas no son sensibles (precio publico de la tienda).
-- No hay backfill: free_games nunca guardo el precio, asi que los datos empiezan en la proxima ingesta.
--
-- ROLLBACK (manual; descomentar y ejecutar para deshacer esta migracion):
--   create or replace view public.current_free_games with (security_invoker = true) as
--     select title, store_id as store, url, image_url, starts_at, ends_at
--     from public.free_games
--     where (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
--       and last_seen_at > now() - interval '48 hours'
--     order by ends_at asc nulls last;
--   -- (si falla por columnas, hacer drop view + recrear y volver a conceder select a anon, authenticated)
--   alter table public.free_games drop column if exists regular_price, drop column if exists currency;

alter table public.free_games add column if not exists regular_price numeric(10,2);
alter table public.free_games add column if not exists currency text;

-- Solo valores reales: un precio habitual debe ser > 0 y llevar moneda ISO de 3 letras.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'free_games_regular_price_chk') then
    alter table public.free_games add constraint free_games_regular_price_chk
      check (regular_price is null or (regular_price > 0 and currency ~ '^[A-Z]{3}$'));
  end if;
end $$;

create or replace view public.current_free_games with (security_invoker = true) as
  select title, store_id as store, url, image_url, starts_at, ends_at, regular_price, currency
  from public.free_games
  where (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
    and last_seen_at > now() - interval '48 hours'
  order by ends_at asc nulls last;

-- create or replace conserva los grants existentes; se reafirman por si acaso (solo lectura).
revoke all on public.current_free_games from anon, authenticated;
grant select on public.current_free_games to anon, authenticated;
