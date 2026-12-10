-- 0009: limite por cliente en request_tracking (20 peticiones/dia por IP). Requiere 0005.
-- ATENCION: se ejecuta contra produccion. Idempotente y NO destructiva.
--
-- La IP sale de la cabecera x-forwarded-for que PostgREST expone en request.headers (primer valor);
-- sin ella se usa 'unknown' (todas esas peticiones comparten cupo). Al pasarse devuelve 'rate'.
--
-- ROLLBACK: volver a ejecutar la definicion de request_tracking de 0005 y
--   drop table if exists public.tracking_rate;

create table if not exists public.tracking_rate (
  ip  text not null,
  day date not null,
  n   int not null default 0,
  primary key (ip, day)
);

alter table public.tracking_rate enable row level security;
revoke all on public.tracking_rate from anon, authenticated;

create or replace function public.request_tracking(p_title text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  t text := btrim(coalesce(p_title, ''));
  k text;
  v_ip text;
  v_n int;
begin
  if char_length(t) < 2 or char_length(t) > 80 or t ~ '[[:cntrl:]]' then
    return 'invalid';
  end if;
  k := btrim(lower(regexp_replace(t, '[^[:alnum:]]+', ' ', 'g')));
  if k = '' then
    return 'invalid';
  end if;

  v_ip := btrim(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1));
  if v_ip = '' then
    v_ip := 'unknown';
  end if;

  insert into tracking_rate (ip, day, n) values (v_ip, current_date, 1)
  on conflict (ip, day) do update set n = tracking_rate.n + 1
  returning n into v_n;
  if v_n > 20 then
    return 'rate';
  end if;
  -- limpieza de dias anteriores
  delete from tracking_rate where day < current_date - 2;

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
