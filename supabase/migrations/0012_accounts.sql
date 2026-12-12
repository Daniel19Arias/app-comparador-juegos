-- Cuentas opcionales: sincroniza favoritos, avisos y «ya lo tengo» entre dispositivos.
-- NO destructiva. APLICAR A MANO (pide permiso). Requiere activar Auth por email en Supabase
-- (Authentication > Providers > Email) y, para Google, el proveedor Google y la URL de redirección de la app.

create table if not exists public.user_data (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key        text not null check (key in ('favorites.v1', 'alerts.v1', 'owned.v1')),
  value      text not null check (length(value) <= 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.user_data enable row level security;

revoke all on public.user_data from anon;
grant select, insert, update, delete on public.user_data to authenticated;

drop policy if exists user_data_select on public.user_data;
drop policy if exists user_data_insert on public.user_data;
drop policy if exists user_data_update on public.user_data;
drop policy if exists user_data_delete on public.user_data;
create policy user_data_select on public.user_data for select to authenticated using (user_id = auth.uid());
create policy user_data_insert on public.user_data for insert to authenticated with check (user_id = auth.uid());
create policy user_data_update on public.user_data for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy user_data_delete on public.user_data for delete to authenticated using (user_id = auth.uid());

-- Borrar la cuenta propia (obligatorio en App Store y Google Play): elimina el usuario y, en cascada, sus datos.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'no autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
