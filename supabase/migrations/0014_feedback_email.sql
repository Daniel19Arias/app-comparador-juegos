-- Aviso por correo de cada comentario nuevo (función notify-feedback + Resend).
-- No destructiva: añade una columna, activa pg_net y crea un disparador.
alter table public.feedback add column if not exists notified_at timestamptz;
update public.feedback set notified_at = now() where notified_at is null; -- los antiguos no se avisan

create extension if not exists pg_net with schema extensions;

create or replace function public.notify_feedback() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform net.http_post(
    url := 'https://zykjsiyxdcupnduerwqm.supabase.co/functions/v1/notify-feedback',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('id', new.id)
  );
  return new;
exception when others then
  return new; -- un fallo del aviso nunca debe impedir guardar el comentario
end $$;

revoke all on function public.notify_feedback() from public, anon, authenticated;
drop trigger if exists feedback_notify on public.feedback;
create trigger feedback_notify after insert on public.feedback
  for each row execute function public.notify_feedback();
