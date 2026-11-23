create table stores (
  id text primary key,
  name text not null
);

create table games (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null
);

create table offers (
  id uuid primary key default gen_random_uuid(),
  game_id uuid references games(id) on delete cascade,
  store_id text references stores(id),
  store_game_id text not null,
  price numeric,
  currency text not null default 'EUR',
  url text not null,
  fetched_at timestamptz not null default now(),
  unique (store_id, store_game_id)
);

create table price_history (
  id bigserial primary key,
  offer_id uuid references offers(id) on delete cascade,
  price numeric,
  recorded_at timestamptz not null default now()
);

insert into stores (id, name) values
  ('steam','Steam'),('epic','Epic Games'),('gog','GOG'),
  ('playstation','PlayStation'),('xbox','Xbox'),
  ('instantgaming','Instant Gaming'),('g2a','G2A');
