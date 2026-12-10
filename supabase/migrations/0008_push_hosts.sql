-- Seguridad: solo se aceptan endpoints de los servicios push reales (evita SSRF ciega desde la ingesta
-- y que alguien llene el cupo con URLs propias). Reemplaza subscribe_push de 0007. APLICAR A MANO (pide permiso).
create or replace function public.subscribe_push(p_endpoint text, p_p256dh text, p_auth text)
returns text
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_endpoint is null
     or p_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'
     or char_length(p_endpoint) > 1000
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

revoke all on function public.subscribe_push(text, text, text) from public;
grant execute on function public.subscribe_push(text, text, text) to anon, authenticated;
