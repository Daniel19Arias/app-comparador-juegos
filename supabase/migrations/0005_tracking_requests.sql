-- 0005: peticiones de seguimiento de precio ("Seguir precio"). Requiere nada previo.
-- ATENCION: se ejecuta contra produccion. Idempotente y NO destructiva.
--
-- Seguridad: la tabla NO es legible ni escribible por anon/authenticated (RLS activado, sin politicas,
-- sin permisos). La unica puerta de entrada es request_tracking(), SECURITY DEFINER, que valida el
-- titulo y limita el numero total de filas (200) y de peticiones por titulo (1000).
--
-- ROLLBACK:
--   drop function if exists public.request_tracking(text);
--   drop table if exists public.tracking_requests;

create table if not exists public.tracking_requests (
  title_key         text primary key,
  title             text not null,
  requests          int not null default 1,
  last_requested_at timestamptz not null default now()
);

alter table public.tracking_requests enable row level security;
revoke all on public.tracking_requests from anon, authenticated;

create or replace function public.request_tracking(p_title text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  t text := btrim(coalesce(p_title, ''));
  k text;
begin
  if char_length(t) < 2 or char_length(t) > 80 or t ~ '[[:cntrl:]]' then
    return 'invalid';
  end if;
  k := btrim(lower(regexp_replace(t, '[^[:alnum:]]+', ' ', 'g')));
  if k = '' then
    return 'invalid';
  end if;

  if exists (select 1 from tracking_requests where title_key = k) then
    update tracking_requests
       set requests = least(requests + 1, 1000), last_requested_at = now()
     where title_key = k;
    return 'ok';
  end if;

  if (select count(*) from tracking_requests) >= 200 then
    return 'full';
  end if;

  insert into tracking_requests (title_key, title) values (k, t)
  on conflict (title_key) do update
    set requests = least(tracking_requests.requests + 1, 1000), last_requested_at = now();
  return 'ok';
end;
$$;

revoke all on function public.request_tracking(text) from public;
grant execute on function public.request_tracking(text) to anon, authenticated;
