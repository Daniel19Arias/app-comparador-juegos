-- 0019: seguimiento propio de uso (contadores anónimos por día). NO destructiva e idempotente.
-- APLICAR A MANO (pide permiso) ANTES de fusionar/publicar el código. Sin esta tabla el envío falla en silencio.
-- Solo guarda CONTADORES: día, plataforma, nombre del evento y cuántas veces. Ningún identificador (ni de dispositivo ni de cuenta),
-- ni direcciones, ni búsquedas, ni títulos de juego. La tabla está cerrada a anon: se lee desde el panel de Supabase.
-- Topes contra abusos: nombres con formato fijo, 80 nombres distintos al día y 200.000 eventos diarios en total.
--
-- ROLLBACK: drop function if exists public.track_events(text, jsonb); drop table if exists public.app_events;

create table if not exists public.app_events (
  day      date not null default (now() at time zone 'utc')::date,
  platform text not null check (platform in ('ios', 'android', 'web')),
  name     text not null check (name ~ '^[a-z0-9_]{2,40}$'),
  n        bigint not null default 0,
  primary key (day, platform, name)
);

alter table public.app_events enable row level security;
revoke all on public.app_events from anon, authenticated;

create or replace function public.track_events(p_platform text, p_events jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_key text;
  v_val jsonb;
  v_n   bigint;
  v_count int := 0;
begin
  if p_platform not in ('ios', 'android', 'web') then return; end if;
  if p_events is null or jsonb_typeof(p_events) <> 'object' then return; end if;
  if (select coalesce(sum(n), 0) from public.app_events where day = v_day) >= 200000 then return; end if;
  for v_key, v_val in select * from jsonb_each(p_events) loop
    exit when v_count >= 30;
    v_count := v_count + 1;
    if v_key !~ '^[a-z0-9_]{2,40}$' then continue; end if;
    if jsonb_typeof(v_val) <> 'number' then continue; end if;
    v_n := least(greatest((v_val)::text::numeric::bigint, 0), 500);
    if v_n = 0 then continue; end if;
    if not exists (select 1 from public.app_events where day = v_day and name = v_key)
       and (select count(distinct name) from public.app_events where day = v_day) >= 80 then continue; end if;
    insert into public.app_events (day, platform, name, n) values (v_day, p_platform, v_key, v_n)
    on conflict (day, platform, name) do update set n = public.app_events.n + excluded.n;
  end loop;
end;
$$;

revoke all on function public.track_events(text, jsonb) from public;
grant execute on function public.track_events(text, jsonb) to anon, authenticated;
