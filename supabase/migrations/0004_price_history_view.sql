-- 0004: vista publica del historial de precios (solo lectura). Requiere 0002.
-- Idempotente y NO destructiva. Se aplica a mano contra produccion.
--
-- ROLLBACK:  drop view if exists public.price_history;

create or replace view public.price_history with (security_invoker = true) as
  select g.title as game_title, o.store_id as store, o.country, o.currency,
         pp.price, pp.regular_price, pp.valid_from
  from price_points pp
  join offers o on o.id = pp.offer_id
  join games g on g.id = o.game_id
  where pp.price is not null;

revoke all on public.price_history from anon, authenticated;
grant select on public.price_history to anon, authenticated;
