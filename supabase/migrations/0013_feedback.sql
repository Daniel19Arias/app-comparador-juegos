-- 0013: comentarios, errores y mejoras enviados desde la app. NO destructiva e idempotente.
-- APLICAR A MANO (pide permiso). Los mensajes solo se leen desde el panel de Supabase (tabla cerrada a anon).
-- Límite por cliente: 5 envíos al día por IP (x-forwarded-for, como request_tracking).
--
-- ROLLBACK: drop function if exists public.submit_feedback(text, text, text, text);
--           drop table if exists public.feedback_rate; drop table if exists public.feedback;

create table if not exists public.feedback (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind       text not null check (kind in ('comentario', 'error', 'mejora')),
  message    text not null check (char_length(message) between 5 and 1000),
  contact    text check (contact is null or char_length(contact) <= 120),
  app        text check (app is null or char_length(app) <= 60)
);

create table if not exists public.feedback_rate (
  ip  text not null,
  day date not null,
  n   int not null default 0,
  primary key (ip, day)
);

alter table public.feedback enable row level security;
alter table public.feedback_rate enable row level security;
revoke all on public.feedback from anon, authenticated;
revoke all on public.feedback_rate from anon, authenticated;

create or replace function public.submit_feedback(p_kind text, p_message text, p_contact text default null, p_app text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  m text := btrim(coalesce(p_message, ''));
  c text := nullif(btrim(coalesce(p_contact, '')), '');
  v_ip text;
  v_n int;
begin
  if p_kind not in ('comentario', 'error', 'mejora') or char_length(m) < 5 or char_length(m) > 1000 then
    return 'invalid';
  end if;
  if c is not null and char_length(c) > 120 then
    return 'invalid';
  end if;

  v_ip := btrim(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1));
  if v_ip = '' then
    v_ip := 'unknown';
  end if;
  insert into feedback_rate (ip, day, n) values (v_ip, current_date, 1)
  on conflict (ip, day) do update set n = feedback_rate.n + 1
  returning n into v_n;
  if v_n > 5 then
    return 'rate';
  end if;
  delete from feedback_rate where day < current_date - 2;

  insert into feedback (kind, message, contact, app) values (p_kind, m, c, left(p_app, 60));
  return 'ok';
end;
$$;

revoke all on function public.submit_feedback(text, text, text, text) from public;
grant execute on function public.submit_feedback(text, text, text, text) to anon, authenticated;
