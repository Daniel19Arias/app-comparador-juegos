-- 0002: catalogo de juegos, ofertas por pais e historial de precios.
-- ATENCION: se ejecuta contra produccion. Revisar antes de aplicar.
--
-- ROLLBACK (manual; descomentar y ejecutar para deshacer esta migracion):
--   drop view if exists public.featured_deals;
--   drop table if exists price_points, offers, games, stores cascade;

-- 0001_init.sql nunca se aplico en ningun entorno, asi que se puede rediseñar el esquema
-- sin migrar datos. Este drop es un no-op en un proyecto sin tablas.
drop table if exists price_history, offers, games, stores cascade;

create table stores (
  id   text primary key,
  name text not null
);

create table games (
  id    uuid primary key default gen_random_uuid(),
  title text not null,
  slug  text not null unique
);

-- Una oferta = un producto de una tienda en un pais (precio y moneda dependen del pais).
create table offers (
  id             uuid primary key default gen_random_uuid(),
  game_id        uuid not null references games(id) on delete cascade,
  store_id       text not null references stores(id),
  store_game_id  text not null,
  country        text not null,
  currency       text not null,
  price          numeric,
  regular_price  numeric,
  discount_pct   int,
  url            text,
  image_url      text,
  last_seen_at   timestamptz,
  unique (store_id, store_game_id, country)
);

-- Historial: la app SOLO inserta una fila cuando cambia el precio (o el precio original).
create table price_points (
  offer_id       uuid not null references offers(id) on delete cascade,
  price          numeric,
  regular_price  numeric,
  valid_from     timestamptz not null default now()
);

create index price_points_offer_valid_from_idx on price_points (offer_id, valid_from desc);
create index offers_game_country_idx on offers (game_id, country);

insert into stores (id, name) values
  ('steam','Steam'),('epic','Epic Games'),('gog','GOG'),
  ('playstation','PlayStation'),('xbox','Xbox'),
  ('instantgaming','Instant Gaming'),('g2a','G2A');

-- Seguridad: RLS en todas las tablas. Lectura publica (select); sin politicas de escritura,
-- asi que solo service_role (que se salta RLS) puede insertar/actualizar/borrar.
alter table stores       enable row level security;
alter table games        enable row level security;
alter table offers       enable row level security;
alter table price_points enable row level security;

create policy "lectura publica" on stores       for select to anon, authenticated using (true);
create policy "lectura publica" on games        for select to anon, authenticated using (true);
create policy "lectura publica" on offers       for select to anon, authenticated using (true);
create policy "lectura publica" on price_points for select to anon, authenticated using (true);

-- Permisos explicitos: se parte de cero y solo se concede select.
revoke all on stores, games, offers, price_points from anon, authenticated;
grant select on stores, games, offers, price_points to anon, authenticated;

-- Ofertas destacadas: descuento >= 20 %, con precio y vistas en las ultimas 36 h.
-- security_invoker = true: la vista respeta el RLS del usuario que consulta (no el del propietario).
-- Una fila por (juego, tienda, pais): distinct on deja la de mayor descuento si hubiera varias
-- (p. ej. dos productos de la misma tienda con el mismo juego); el order by exterior las ordena.
create view public.featured_deals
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
    and o.last_seen_at > now() - interval '36 hours'
  order by g.id, o.store_id, o.country, o.discount_pct desc, o.price asc
) d
order by discount_pct desc;

revoke all on public.featured_deals from anon, authenticated;
grant select on public.featured_deals to anon, authenticated;
