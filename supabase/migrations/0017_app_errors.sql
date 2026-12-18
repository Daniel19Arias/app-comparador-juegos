-- 0017: informes de fallos de la app móvil. NO destructiva e idempotente.
-- APLICAR A MANO (pide permiso) ANTES de fusionar/publicar el código. Sin esta tabla la app falla en silencio.
-- Solo guarda: día, sistema, versión, dónde ocurrió, mensaje y pila recortados. SIN identificador de dispositivo ni cuenta.
-- Cerrada a anon: se lee desde el panel de Supabase. Tope global de 500 informes al día contra abusos.
--
-- ROLLBACK: drop function if exists public.report_error(text, text, text, text, text); drop table if exists public.app_errors;

create table if not exists public.app_errors (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default now(),
  platform text not null check (platform in ('ios', 'android')),
  version  text not null check (char_length(version) <= 20),
  place    text not null check (char_length(place) <= 40),
  message  text not null check (char_length(message) <= 300),
  stack    text not null default '' check (char_length(stack) <= 1200)
);

alter table public.app_errors enable row level security;
revoke all on public.app_errors from anon, authenticated;

create or replace function public.report_error(p_platform text, p_version text, p_where text, p_message text, p_stack text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_platform not in ('ios', 'android') then return; end if;
  if p_version is null or char_length(p_version) > 20 then return; end if;
  if p_where is null or char_length(p_where) > 40 then return; end if;
  if p_message is null or char_length(p_message) > 300 then return; end if;
  if coalesce(char_length(p_stack), 0) > 1200 then return; end if;
  if (select count(*) from public.app_errors where at > now() - interval '1 day') >= 500 then return; end if;
  insert into public.app_errors (platform, version, place, message, stack)
  values (p_platform, p_version, p_where, p_message, coalesce(p_stack, ''));
end;
$$;

revoke all on function public.report_error(text, text, text, text, text) from public;
grant execute on function public.report_error(text, text, text, text, text) to anon, authenticated;
