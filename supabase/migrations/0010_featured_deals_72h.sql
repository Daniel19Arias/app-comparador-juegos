-- La vista de ofertas destacadas pasa de 36 h a 72 h: si un día falla o se retrasa la ingesta,
-- el carrusel y las filas del inicio no desaparecen. APLICADA en producción (dic 2026).
create or replace view public.featured_deals
with (security_invoker = true) as
select game_title, store, price, regular_price, discount_pct, currency, country, url, image_url, last_seen_at
from (
  select distinct on (g.id, o.store_id, o.country)
    g.title         as game_title,
    o.store_id      as store,
    o.price         as price,
    o.regular_price as regular_price,
    o.discount_pct  as discount_pct,
    o.currency      as currency,
    o.country       as country,
    o.url           as url,
    o.image_url     as image_url,
    o.last_seen_at  as last_seen_at
  from offers o
  join games g on g.id = o.game_id
  where o.price is not null
    and o.discount_pct >= 20
    and o.last_seen_at > now() - interval '72 hours'
  order by g.id, o.store_id, o.country, o.discount_pct desc, o.price asc
) d
order by discount_pct desc;
