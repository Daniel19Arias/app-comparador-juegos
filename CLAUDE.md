# app-comparador-juegos

App móvil (Android/iOS) que compara precios de videojuegos entre tiendas:
Steam, Epic, GOG, PlayStation, Xbox. Futuro: Instant Gaming, G2A, etc.

## Stack
- React Native + Expo (SDK 52) + TypeScript estricto, navegación con Expo Router (`app/`).
- Backend: Supabase (Postgres + Edge Functions) — esquema en `supabase/migrations/`.

## Arquitectura clave: StoreAdapter
- Contrato en `src/stores/types.ts`. Cada tienda = un archivo en `src/stores/` que exporta un `StoreAdapter`.
- Registrar en `src/stores/index.ts`. NO meter lógica específica de tienda fuera de su adaptador.
- `src/services/compare.ts` consulta todos en paralelo con `Promise.allSettled`: una tienda caída no rompe las demás.

## Fuentes de datos
- Steam: `store.steampowered.com/api/storesearch` (implementado).
- Epic / GOG: endpoints públicos no oficiales (pendiente).
- Xbox: endpoints públicos de `displaycatalog.mp.microsoft.com` (implementado y verificado; el autosuggest busca por inicio de título).
- PlayStation: sin API oficial; su web carga resultados con JS, así que leer el HTML no sirve (adaptador desactivado en `futureAdapters`). Pendiente: agregador con clave o su GraphQL.
- Web: la app se despliega como web en Vercel y las tiendas se consultan vía la Edge Function `store-proxy` (CORS, lista blanca de hosts) en `supabase/functions/`.
- Instant Gaming / G2A: probable afiliación o scraping; mantener tras el adaptador.

## Comandos
- `npm install`, `npm start` (Expo), `npm run typecheck`.

## Convenciones
- Idioma de la UI y comentarios: español. Código e identificadores: inglés.
- Precios en número + código de moneda ISO; `null` si no disponible.
- Commits pequeños, estilo `feat:`/`fix:`/`chore:`.
