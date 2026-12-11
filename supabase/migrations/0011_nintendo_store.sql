-- Nintendo eShop (Europa) como tienda: `offers.store_id` referencia `stores(id)`, así que sin esta fila
-- la ingesta no puede guardar ofertas de Nintendo. No destructiva. PENDIENTE de aplicar a mano (pide permiso).
-- Hasta aplicarla, `scripts/ingest.ts` omite las tiendas que no están en `stores` (avisa y sigue con el resto).
insert into stores (id, name) values ('nintendo', 'Nintendo eShop')
on conflict (id) do nothing;
