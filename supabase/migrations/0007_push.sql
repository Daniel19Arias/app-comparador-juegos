-- 0007: avisos push (web) de juegos gratis. Requiere 0003 (free_games).
-- ATENCION: se ejecuta contra produccion. Idempotente y NO destructiva.
--
-- Seguridad: push_subscriptions y push_config NO son legibles ni escribibles por anon/authenticated
-- (RLS activado, sin politicas, sin permisos). Solo el service_role (ingesta) las lee. La web entra por
-- subscribe_push / unsubscribe_push / push_public_key (SECURITY DEFINER). push_config guarda el par VAPID
-- (lo crea la ingesta la primera vez; la clave privada nunca sale de la base).
--
-- ROLLBACK:
--   drop function if exists public.subscribe_push(text, text, text);
--   drop function if exists public.unsubscribe_push(text);
--   drop function if exists public.push_public_key();
--   drop table if exists public.push_subscriptions;
--   drop table if exists public.push_config;
--   alter table public.free_games drop column if exists notified_at;

alter table public.free_games add column if not exists notified_at timestamptz;

create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

create table if not exists public.push_config (
  id          int primary key default 1 check (id = 1),
  public_key  text not null,
  private_key text not null
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

create or replace function public.push_public_key()
returns text
language sql
security definer
set search_path = public
as $$ select public_key from push_config where id = 1 $$;

create or replace function public.subscribe_push(p_endpoint text, p_p256dh text, p_auth text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint) > 1000
     or coalesce(char_length(p_p256dh), 0) not between 20 and 200
     or coalesce(char_length(p_auth), 0) not between 10 and 100 then
    return 'invalid';
  end if;
  if not exists (select 1 from push_subscriptions where endpoint = p_endpoint)
     and (select count(*) from push_subscriptions) >= 5000 then
    return 'full';
  end if;
  insert into push_subscriptions (endpoint, p256dh, auth) values (p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
  return 'ok';
end;
$$;

create or replace function public.unsubscribe_push(p_endpoint text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from push_subscriptions where endpoint = p_endpoint;
  return 'ok';
end;
$$;

revoke all on function public.push_public_key() from public;
revoke all on function public.subscribe_push(text, text, text) from public;
revoke all on function public.unsubscribe_push(text) from public;
grant execute on function public.push_public_key() to anon, authenticated;
grant execute on function public.subscribe_push(text, text, text) to anon, authenticated;
grant execute on function public.unsubscribe_push(text) to anon, authenticated;
