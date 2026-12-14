-- Sincroniza también los ajustes de la cuenta (país, vista, orden, búsquedas recientes…).
-- NO destructiva: solo amplía la lista de claves permitidas de public.user_data. APLICAR A MANO (pide permiso).
alter table public.user_data drop constraint if exists user_data_key_check;
alter table public.user_data add constraint user_data_key_check check (key in (
  'favorites.v1', 'alerts.v1', 'owned.v1',
  'searches.v1', 'country.v1', 'listprefs.v1', 'view.v1', 'favsort.v1', 'favalerts.v1', 'onboarded.v1'
));
