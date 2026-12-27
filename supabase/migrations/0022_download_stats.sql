-- 0022: contador de descargas visible solo para el dueño. NO destructiva e idempotente. APLICAR A MANO (pide permiso).
-- Los clics ya se guardan como contadores anónimos en `app_events` (`download_ios` y `download_android`); esto solo permite leerlos.
-- El dueño se da de alta a mano, por el id de su cuenta y SIN escribir su correo aquí (el repositorio es público):
--   insert into public.app_owners (user_id) select id from auth.users where email = '…' on conflict do nothing;
--
-- ROLLBACK: drop function if exists public.download_stats(); drop table if exists public.app_owners;

create table if not exists public.app_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.app_owners enable row level security;
revoke all on public.app_owners from anon, authenticated;

-- Quien no sea dueño recibe null, igual que si no hubiera nada que ver. Los días son los de `app_events` (UTC).
create or replace function public.download_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when exists (select 1 from public.app_owners o where o.user_id = auth.uid()) then (
    select jsonb_object_agg(k.key, (
      select jsonb_build_object(
        'today', coalesce(sum(e.n) filter (where e.day = (now() at time zone 'utc')::date), 0),
        'week',  coalesce(sum(e.n) filter (where e.day > (now() at time zone 'utc')::date - 7), 0),
        'total', coalesce(sum(e.n), 0))
      from public.app_events e where e.name = 'download_' || k.key))
    from (values ('ios'), ('android')) as k (key)
  ) end;
$$;

revoke all on function public.download_stats() from public, anon;
grant execute on function public.download_stats() to authenticated;
