-- 0016: medición anónima de la app móvil (una señal al día por dispositivo). NO destructiva e idempotente.
-- APLICAR A MANO (pide permiso) ANTES de fusionar/publicar el código. Sin esta tabla la app falla en silencio.
-- Solo guarda: identificador aleatorio del dispositivo (no es personal ni se enlaza con cuentas), día, sistema y versión.
-- La tabla está cerrada a anon: se lee desde el panel de Supabase. Tope global de 5000 señales al día contra abusos.
--
-- ROLLBACK: drop function if exists public.ping_app(text, text, text); drop table if exists public.app_pings;

create table if not exists public.app_pings (
  device   text not null check (char_length(device) between 16 and 64),
  day      date not null default (now() at time zone 'utc')::date,
  platform text not null check (platform in ('ios', 'android')),
  version  text not null check (char_length(version) <= 20),
  primary key (device, day)
);

alter table public.app_pings enable row level security;
revoke all on public.app_pings from anon, authenticated;

create or replace function public.ping_app(p_device text, p_platform text, p_version text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
begin
  if p_device is null or p_device !~ '^[A-Za-z0-9]{16,64}$' then return; end if;
  if p_platform not in ('ios', 'android') then return; end if;
  if p_version is null or char_length(p_version) > 20 then return; end if;
  if (select count(*) from public.app_pings where day = v_day) >= 5000 then return; end if;
  insert into public.app_pings (device, day, platform, version) values (p_device, v_day, p_platform, p_version)
  on conflict (device, day) do nothing;
end;
$$;

revoke all on function public.ping_app(text, text, text) from public;
grant execute on function public.ping_app(text, text, text) to anon, authenticated;
