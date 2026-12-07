# Comparador de Juegos

Compara el precio de un videojuego entre **Steam, Epic, GOG y Xbox** (PlayStation pendiente), con ofertas del momento, juegos gratis, novedades, historial de precios y avisos. Funciona como web instalable (PWA) y como app (Expo / React Native).

Web: https://app-comparador-juegos.vercel.app

## Qué incluye
- Búsqueda progresiva en varias tiendas a la vez (una tienda caída no rompe las demás).
- Inicio con carrusel de mejores ofertas, filtro por tienda, recién salidos, próximos lanzamientos, gratis de Epic y Amazon Prime.
- Ficha de cada juego: dónde comprarlo, historial, mínimos por periodo y «Mínimo histórico».
- Avisos de precio (baja de X, mínimo histórico, descuento mínimo), favoritos, «Ya lo tengo» e importación desde Steam.
- Sin cuentas, sin anuncios, sin analítica: todo lo personal se guarda en el dispositivo.

## Desarrollo
```bash
npm install
npm start             # Expo (web: pulsa w)
npm run typecheck
npm test              # vitest
npm run build:web:e2e && npm run test:e2e   # Playwright (npx playwright install chromium)
```

## Estructura
- `app/`: pantallas (Expo Router). `src/stores/`: un adaptador por tienda (`StoreAdapter`). `src/features/`: lógica pura y hooks. `src/components/`: interfaz.
- `supabase/`: migraciones y función `store-proxy` (CORS y lista blanca de hosts para la web).
- `scripts/` y `.github/workflows/`: ingestas (precios, gratis, novedades) y monitor de tiendas.
- `data/`: juegos seguidos, lista manual de próximos lanzamientos y Amazon Prime.

Arquitectura, decisiones y operación (secretos, migraciones, ingestas) en [`CLAUDE.md`](CLAUDE.md).

## Aviso
Proyecto independiente, sin afiliación con las tiendas. Los precios son orientativos; vale el de la tienda. Detalles en `/legal` dentro de la web.
