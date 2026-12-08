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
- Steam: `store.steampowered.com/api/storesearch` (implementado; portada vía `cdn.cloudflare.steamstatic.com/steam/apps/{id}/header.jpg`).
- Epic: GraphQL público no oficial de `store.epicgames.com/graphql` (implementado y verificado con búsquedas reales).
- GOG: catálogo público `catalog.gog.com/v1/catalog` (implementado y verificado; el antiguo `embed.gog.com/.../filtered` ignoraba la búsqueda).
- Xbox: endpoints públicos de `displaycatalog.mp.microsoft.com` (implementado y verificado; el autosuggest busca por inicio de título).
- PlayStation: sin API oficial; su web carga resultados con JS, así que leer el HTML no sirve (adaptador desactivado en `futureAdapters`). Pendiente: agregador con clave o su GraphQL.
- Web: la app se despliega como web en Vercel y las tiendas se consultan vía la Edge Function `store-proxy` (CORS, lista blanca de hosts) en `supabase/functions/`.
- Instant Gaming / G2A: probable afiliación o scraping; mantener tras el adaptador.

## Comandos
- `npm install`, `npm start` (Expo), `npm run typecheck`, `npm test` (vitest).
- Pruebas en navegador (Playwright, job `e2e` de la CI): `npm run build:web:e2e` y `npm run test:e2e`. Toda la red se simula en `e2e/helpers.ts`; cubren rutas directas, navegación, desbordamiento horizontal (320-1100 px), novedades, avisos, favoritos y seguimiento. Localmente hace falta un Chromium: `npx playwright install chromium` (o `PW_CHROMIUM_PATH`). Al arreglar un fallo visible, añade su prueba en `e2e/`.

## Flujo de trabajo (autorizado por el dueño)
- Cada mejora: rama `claude/…` → PR → esperar CI en verde → fusionar (squash) → redesplegar en Vercel, SIN pedir permiso cada vez. Se sigue pidiendo permiso para: aplicar SQL/migraciones en Supabase, lanzar ingestas, cambiar la red del entorno, borrar datos o ramas ajenas, y cualquier gasto.

## Convenciones
- Idioma de la UI y comentarios: español. Código e identificadores: inglés.
- Precios en número + código de moneda ISO; `null` si no disponible.
- Commits pequeños, estilo `feat:`/`fix:`/`chore:`.

## Pendientes y decisiones aplazadas
- **Proxy `store-proxy` sin proteger (decisión: dejarlo así de momento).** La versión DESPLEGADA en Supabase (v8) deja pasar todo y solo registra `[AUTH] mismatch`. El archivo del repo (`supabase/functions/store-proxy/index.ts`) exige la cabecera `apikey`; no coinciden a propósito. Para activarla: desplegar el archivo del repo. Ya verificado en logs: la función compara con `SUPABASE_ANON_KEY`, que en este proyecto es la clave nueva `sb_publishable_…`, y la web ya envía esa clave (`.env.production`). Aviso: la clave es pública (va en el bundle), así que solo frena el uso casual; el límite real es la lista blanca de hosts. Tras desplegarla, comprobar una búsqueda en la web y, si falla, volver a una versión permisiva.
- **PlayStation desactivado (`futureAdapters`).** La web de Sony carga los resultados con JS y no hay API pública; el JS de la página no expone rutas ni hashes (revisado, ronda inútil). Opciones: agregador de precios con clave de API (ninguno verificado aún) o dejarlo fuera.
- **Instant Gaming / G2A:** decisión tomada: NO scrapear. Pendiente de conseguir su programa de afiliados o un feed oficial; hasta entonces quedan fuera (adaptadores vacíos en `futureAdapters`).
- **Alertas de precio:** solo locales (`alerts.v1`), se comprueban al abrir la app; sin notificaciones push ni cuentas. En nativo se guardan con AsyncStorage (igual que favoritos, país y vista). Reglas (`kind` en `PriceAlert`, opcional: sin él = precio): «baja de X», «mínimo histórico» (`fetchHistoricLows` solo si hay avisos de ese tipo) y «descuento ≥ N %» (sobre `regularPrice` de la mejor oferta; sin precio normal no salta). «Ya lo tengo» (`owned.v1`, `src/features/owned.ts`, botón en la ficha): quita el aviso del juego y los avisos de juegos tenidos no se comprueban.
- **SEO limitado:** la web es una sola página (`output: single`): hay metadatos, `robots.txt` y título dinámico en `/juego/[key]`, pero NO sitemap ni páginas prerenderizadas (falta dominio definitivo y datos de juegos en build). Siguiente paso real: `output: "static"` + `generateStaticParams` con los juegos de `tracked-games.json`.
- **App nativa sin probar en dispositivo:** compila (`expo export --platform android` OK) y la persistencia usa AsyncStorage, pero nunca se ha abierto en un móvil real. En nativo las peticiones TAMBIÉN van por el proxy (`storeFetch` usa `EXPO_PUBLIC_STORE_PROXY_URL` si existe; directo desde el móvil Epic devolvía un desafío anti-bot y no salían ofertas de Epic); el contenido respeta la zona segura (`app/_layout.tsx`, `useSafeAreaInsets`, solo nativo). Probar con `npm start` + Expo Go: guardar un favorito y un aviso, cerrar la app del todo y reabrir.
- **Función `ps-discover` en Supabase:** stub inerte (410) que no se pudo borrar con las herramientas; borrar a mano desde el panel.
- **Xbox:** el autosuggest busca por inicio de título; el adaptador prueba "q" y "the q". Podría ampliarse con más variantes.
- **Agrupación entre tiendas:** las ediciones equivalentes (Deluxe, Ultimate, Complete, GOTY) se unen entre tiendas; ediciones distintas siguen en tarjetas separadas porque sus precios no son comparables (`splitEdition` en `grouping.ts`).

## Diseño
- «Estantería de juegos»: neutros sin tinte azul (`tokens.ts`), una sola familia (Archivo), portadas a sangre con el precio en texto blanco sobre la imagen, esquinas casi rectas (2 px), sin placas recortadas ni mayúsculas sostenidas. El amarillo `signal` solo significa ahorro/mínimo; los enlaces van en tinta y subrayados (`colors.focus` = tinta/blanco).
- Sin imagen, `CoverArt` pone una portada tipográfica (color mate por título + el título). Con `label={false}` solo el color (cuando el título ya está al lado). En `GameCard` el título bajo la portada se omite si no hay imagen para no repetirlo.
- Ficha `/juego/[key]`: filas de tienda sin caja (solo filete; la mejor en amarillo), aviso de mínimo en una franja amarilla en frase normal, gráfico de escalones sin marco ni chips (el tramo mínimo en amarillo; el precio de los tramos estrechos va encima de la barra).

## PWA (instalable)
- Con `output: "single"` Expo IGNORA `app/+html.tsx`; la cabecera real (manifest, iconos, fuentes de Google, metadatos iOS, registro del SW) está en `public/index.html`. `public/sw.js` guarda solo la página y `/_expo/*`; tiendas, Supabase y otros dominios no se tocan. Playwright bloquea service workers (`serviceWorkers: 'block'`). Instalar: abrir la web en el móvil > «Añadir a pantalla de inicio».

## Uso diario
- Orden (`sort`) y «ocultar extras» se guardan en `listprefs.v1` (`src/features/prefs.ts`, `useListPrefs`); las tiendas elegidas NO (son de cada búsqueda). `useOnline` muestra «Sin conexión…» cuando el navegador lo indica.
- Ficha: «Compartir» (`ShareButton`, `src/features/share.ts`): Web Share / `Share` nativo, o copia el enlace `/juego/<clave>`. Mínimos por periodo y «Ha bajado N veces» salen de `lowestWithin` y `saleStats` (`priceHistory.ts`).

## Amazon Prime (Luna)
- «Con Amazon Prime» (inicio, tras «Gratis esta semana»): juegos de PC que los miembros de Prime canjean y se quedan. NO hay API pública ni feed (GamerPower no los trae y Amazon no se rastrea): la lista es manual en `data/prime.json` (`title`, `from` AAAA-MM-DD, `redeemOn` epic|gog|amazon, `until` opcional). Sin `until` se muestra hasta 35 días tras `from`; los que aún no han llegado salen si faltan ≤10 días (`parsePrime`, `src/features/prime.ts`). Sin imágenes: portada tipográfica. Requiere redesplegar la web al editarla.
- Un aviso semanal (viernes 10:43 Madrid) revisa la lista con búsqueda web y 2 fuentes; las entregas van sobre todo en jueves (nov-dic 2026: jueves 3/5/10/12/17/19 y algunos martes 22/24/29), no hay día fijo. Lista de diciembre 2026 verificada con GGRecon y WorthPlaying.

## Rendimiento
- Búsqueda progresiva: `compareGame(..., onPartial)` avisa con cada tienda que responde con juegos; la pantalla los muestra y pone «Buscando en más tiendas…» hasta el final (los fallos y el mínimo histórico solo se calculan al terminar).
- `vercel.json`: `/_expo/*` y `/assets/*` con caché inmutable (nombres con hash). `public/index.html`: `preconnect` a Supabase y Steam, `dns-prefetch` a las CDN de imágenes.
- `sizedImage` (`src/lib/imageSize.ts`) pide portadas de Epic (`?w=640&resize=1&quality=medium`) y Xbox (`?w=640&q=80`) más pequeñas; los parámetros NO están verificados contra la CDN real (si una portada deja de salir, quitar esto en `epic.ts`/`xbox.ts`). RN-web no tiene carga diferida nativa en `Image`; la lista ya se virtualiza con FlatList.

## Operación de precios
- **Orden:** 1) aplicar a mano `supabase/migrations/0002_catalog_prices.sql` (reemplaza el esquema de 0001, que nunca se aplicó); 2) crear los secretos; 3) lanzar "Ingest prices" con `workflow_dispatch`.
- **Secretos de GitHub** (Settings > Secrets and variables > Actions): `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (clave service_role: solo ahí, nunca en el repo ni en `.env`). El monitor de tiendas no necesita secretos.
- `npm run ingest -- --dry-run [--limit=5]` muestra qué escribiría sin tocar nada (no necesita claves). Los títulos seguidos están en `data/tracked-games.json` (editable). Cron diario 04:23 UTC (antes 12 h y 6 h: con ~265 títulos, ~7 s cada uno, son ~30 min por ejecución; a 12 h pasaría de los minutos gratis de Actions en repo privado). Catálogo ampliado a ~265 (saga Call of Duty, 2024-2026): los títulos que una tienda no encuentre se saltan sin error; solo guarda en `price_points` cuando cambia el precio.
- **Juegos gratis (Epic):** 1) aplicar a mano `supabase/migrations/0003_free_games.sql` (crea `free_games` y la vista `current_free_games`; no destructiva); 2) los secretos ya existen; 3) lanzar "Ingest free games" (`workflow_dispatch`) una vez; luego corre 4 veces al día (16:07, 16:37, 18:17 y 09:17 UTC; Epic rota a las 16:00 y en Navidad hay un juego misterioso diario). `npm run ingest:free -- --dry-run` no necesita claves. La ingesta guarda también la promoción ya anunciada con `starts_at` futuro: la vista `current_free_games` la muestra sola al llegar su fecha (Epic rota los jueves 16:00 UTC y la ingesta corre una vez al día; antes quedaba vacío hasta la ejecución siguiente). El formato del endpoint de Epic (`freeGamesPromotions`) NO está verificado contra la red real: comprobar con el dry-run.
- **Seguimiento a demanda:** 1) aplicar a mano `supabase/migrations/0005_tracking_requests.sql` (tabla `tracking_requests` cerrada a anon + función `request_tracking`, con tope de 200 títulos y 1000 peticiones por título); 2) la ingesta de precios suma los 30 títulos más pedidos a `data/tracked-games.json` (si la tabla no existe, sigue solo con la lista fija). El botón «Seguir el precio» sale en `/juego/[key]` cuando no hay historial. Los títulos pedidos no se moderan: pueden ser basura; el tope lo limita. Para vaciarlos: `delete from tracking_requests`.
- **Novedades (`/novedades`):** 1) aplicar a mano `supabase/migrations/0006_releases.sql` (tabla `releases` y vista `current_releases`; no destructiva); 2) lanzar «Ingest releases» (`workflow_dispatch`) una vez; luego corre a diario. `npm run ingest:releases -- --dry-run` no necesita claves. Fuente: `featuredcategories` de Steam (nuevos y próximos; la fecha de los próximos sale de `appdetails`); el formato NO está verificado contra la red real: comprobar con el dry-run. GOG también aporta novedades (catálogo público `catalog.gog.com`, ordenado por fecha; formato VERIFICADO con la red real: nuevos = últimos 30 días según `storeReleaseDate`, próximos = hasta 90 días; un fallo de GOG no impide guardar lo de Steam). Epic y Xbox aún no: el GraphQL de Epic devuelve un desafío de Cloudflare a las IP del entorno de desarrollo (no verificable desde aquí) y Xbox: el host `reco-public.rec.mp.microsoft.com` no resuelve desde el entorno de desarrollo (502 del proxy), así que su feed sigue sin verificar y no se ha implementado. «Mínimo histórico»: insignia en `/juego/[key]` cuando el mejor precio vivo iguala o mejora el mínimo del historial (`isHistoricLow`); también en las tarjetas y filas de la búsqueda (franja amarilla bajo la portada), con UNA petición a `price_history` por búsqueda (`fetchHistoricLows`, máx. 24 juegos; si falla, sin insignia). **Juego destacado** (arriba de Novedades, `src/features/featured.ts`): puntúa favoritos (+100), avisos (+90), búsquedas recientes (+70, historial local `searches.v1`), `hype` manual 0-100 de `data/upcoming.json` (×0.6) y cercanía de fecha. El hype de un juego ya salido se apaga linealmente en 30 días (`HYPE_FADE_DAYS`) y un «salido» de la lista manual deja de mostrarse a los 45 días de su lanzamiento (`MANUAL_NEW_DAYS`): ya no hay que borrarlo a mano. El «hype» es criterio editorial, NO una medida real (las tiendas no publican deseados); `aliases` permite que «gta» encuentre GTA VI. Todo el perfil queda en el dispositivo. `data/upcoming.json` es la lista manual de destacados (p. ej. GTA VI, solo consola): ahí se corrige a mano y requiere redesplegar la web; GTA VI está como `kind: "new"` con fecha 19-nov-2026 confirmada (blog de PlayStation y Xbox Wire) y enlaces a PlayStation Store y Xbox (`links`); los enlaces de tienda no se abrieron desde el entorno, comprobar a mano.
- `npm run check:stores` consulta cada tienda activa con búsquedas conocidas; el workflow "Stores health" (diario) abre/actualiza la incidencia "Una tienda ha cambiado su formato". Las IP de GitHub pueden estar bloqueadas por alguna tienda: confirmar en local.
- Los scripts de `scripts/` corren con `tsx` y `scripts/tsconfig.json`, que sustituye `react-native` por el stub de tests (en Node no hay CORS, van directos sin proxy).

## Importar wishlist de Steam
- En favoritos (enlace en el inicio si no hay ninguno): pegar el enlace `/profiles/7656…` o el SteamID64 (los alias `/id/nombre` no sirven). `src/services/steamWishlist.ts` llama a `api.steampowered.com/IWishlistService/GetWishlist/v1` y resuelve nombres con `appdetails` (máx. 40, de 5 en 5); la lista debe ser pública. El formato de la API NO está verificado contra la red real (solo con mocks). En web exige la versión de `store-proxy` del repo, que añade `api.steampowered.com` a la lista blanca: hasta desplegarla (pide permiso) la web mostrará «No se pudo importar»; en nativo va directo.

- Wishlist + seguimiento: casilla opt-in «Seguir también su precio» en `SteamImport`: tras importar llama a `requestTrackingMany` (`services/tracking.ts`, en serie, tope 20, para si el cupo se llena) y guarda las claves con `addRequested`. Reusa `request_tracking` (sin migración); el aviso de privacidad lo menciona.

- Bienvenida (primera visita): `Onboarding` (`src/components/Onboarding.tsx`, `src/features/onboarding.ts`) bajo el titular del inicio, 3 puntos y «Entendido»; se recuerda en `onboarded.v1`. `mockBackend` la da por vista salvo `firstVisit: true`.

## Avisos push de juegos gratis (web)
- Botón «Avisarme de los juegos gratis de Epic» (`PushToggle`, inicio; solo si el navegador soporta Push, hay service worker y el servidor tiene clave). `src/services/push.ts` (`getPushState`/`enablePush`/`disablePush`), `public/sw.js` (`push` y `notificationclick`). iOS: solo con la web instalada («Añadir a pantalla de inicio»).
- Servidor: `supabase/migrations/0007_push.sql` (APLICAR A MANO, pide permiso: `free_games.notified_at`, `push_subscriptions`, `push_config`, RPC `subscribe_push`/`unsubscribe_push`/`push_public_key`). El par VAPID lo crea `npm run ingest:free` la primera vez (clave privada solo en `push_config`, nunca sale de la base). Orden: 1) aplicar 0007; 2) lanzar «Ingest free games» una vez (crea la clave y marca lo actual como avisado); 3) ya se puede activar en la web.
- Envío: tras guardar, `ingest-free.ts` avisa de los gratis vigentes con `notified_at` nulo (`runPush`, `src/lib/pushSend.ts`) y los marca; borra suscripciones 404/410. Un fallo (p. ej. sin 0007) solo avisa y no rompe la ingesta. Si Epic cambia el título del misterioso conservando el id, NO se vuelve a avisar.
- Sin 0007 el botón no se muestra (la RPC `push_public_key` falla).

- Tráiler en la ficha (`TrailerSection`, `src/services/trailer.ts`, `src/features/trailer.ts`): si hay oferta de Steam, `appdetails?filters=movies` (por el proxy) → primer tráiler. Formato REAL verificado (dic 2026): solo `hls_h264` y `dash_*` (ya no hay mp4/webm; el parser los acepta por si vuelven). Web: póster + «Reproducir tráiler»; al pulsar, HLS nativo (Safari/iOS) o `hls.js@1.5.17` cargado desde jsdelivr en ese momento; si falla (CORS, red), enlace a la página de Steam. Nativo: enlace que abre el `.m3u8`. Solo juegos con oferta en Steam; sin tráiler no se muestra la sección. Reproducción real en navegadores de escritorio NO verificada (CORS de video.akamai.steamstatic.com).

## iPhone sin cuenta de pago (sideloading)
- `app.json` tiene `ios.bundleIdentifier` (`app.comparadorjuegos.mobile`). El workflow manual «iOS sin firmar» (`.github/workflows/ios-sin-firmar.yml`, macOS: gasta minutos, PIDE PERMISO lanzarlo) hace `expo prebuild` + `xcodebuild` sin firma y deja el artefacto `ComparadorJuegos-ios` (.ipa, 7 días). NUNCA se ha ejecutado ni probado en un iPhone: el esquema de Xcode se toma del nombre del `.xcworkspace` generado, y la versión de Xcode de `macos-15` pueden requerir ajuste.
- Instalación: descargar el .ipa, firmarlo con un Apple ID gratuito (xtool, AltStore o Sideloadly; requiere un ordenador con el iPhone conectado) y volver a firmar cada 7 días. Máx. 3 apps; sin push nativo ni TestFlight (eso exige la cuenta de pago).

## Importar biblioteca («Ya lo tengo» en bloque)
- Enlace «Importar biblioteca y lista de deseos» en el inicio → `LibraryImport`. Steam: SteamID64 + clave de API del usuario → `IPlayerService/GetOwnedGames` (`importSteamLibrary`); la clave se usa una vez y NO se guarda. Epic/GOG/otras: pegar títulos (uno por línea; `parseTitleList`). Los juegos se guardan en `owned.v1` por clave normalizada (`normalizeTitle`), así que ediciones con otro nombre pueden no coincidir. No hay inicio de sesión en Epic/GOG (sin API pública; no se guardan contraseñas ni tokens). Formato de Steam NO verificado contra la red real (solo mocks); en web usa el proxy (`api.steampowered.com` ya en la lista blanca del repo; falta desplegarlo).

## Inicio (ofertas)
- `DealsSection`: «Mejores ofertas» = portada grande de la primera con imagen (`DealHero`), chips por tienda (solo las presentes) y rejilla con `useGrid` (8 y «Ver N más»); `fetchFeaturedDeals` pide hasta 24 (`DEALS_LIMIT`), ordenadas por descuento. Orden del inicio: titular, enlace de importar, ofertas, gratis, Prime, favoritos. El filtro de tienda no se recuerda.
- Carrusel (`DealCarousel`, arriba de «Mejores ofertas»): las 5 primeras ofertas (con imagen primero), deslizable, flechas y puntos (`role=radio`), avanza solo cada 6 s salvo `prefers-reduced-motion` o si el puntero/dedo está encima. La rejilla muestra el resto.
- Filas del inicio (`ReleasesRows`, tras las ofertas): «Recién salidos» y «Próximos lanzamientos», deslizables, con tiendas (`fetchReleases`) + `data/upcoming.json`; sin datos no se muestran. GOG: `parseGog` salta los productos sin precio o sin forma en vez de fallar toda la búsqueda (solo lanza `parse` si ninguno tiene título). En e2e, tras navegar desde el inicio el inicio sigue montado: usa `.last()` en `getByText` repetidos.

## Publicación (web)
- Aviso legal y privacidad en `/legal` (`src/features/legal.ts`; `CONTACT_EMAIL` ya tiene el correo del dueño; se ve en la página pública). Página 404 en `app/+not-found.tsx`. Cabeceras de seguridad en `vercel.json` (sin CSP: Expo inyecta scripts en línea). `public/index.html`: canonical, Open Graph con `og.png` (1200x630) y Twitter card grande. `public/sitemap.xml` se genera con `npx tsx --tsconfig scripts/tsconfig.json scripts/sitemap.ts` (regenerar al editar `tracked-games.json`). Sin cookies, cuentas ni analítica: no hace falta banner de cookies.
- Fuentes autoalojadas: `public/fonts/archivo-*.woff2` (latin y latin-ext, 400/600/700/800) con `@font-face` en `public/index.html`; ya no se pide nada a Google Fonts (RGPD).
- Medición (Lighthouse móvil, dist-e2e sin red): accesibilidad 100, SEO 100, rendimiento ~80. El cuello es el bundle único de ~1 MB (`output: single`, sin división por rutas). Las ofertas reservan su hueco mientras cargan (`deals === null`) para no desplazar el contenido; `ReleasesRows` va tras Prime por el mismo motivo.
- Tipo de tienda (`STORE_KIND`, `src/theme/stores.ts`): `official` (Steam, Epic, GOG, Xbox, PlayStation) frente a `keys` (Instant Gaming, G2A si algún día se activan). La ficha rotula cada oferta con «Tienda oficial» o «Reventa de claves»; si se añade una tienda de claves, debe marcarse `keys` y revisar el aviso legal.
- Sugerencias del buscador (`suggest`, `Suggestions`): con el cuadro enfocado salen las búsquedas recientes (sin texto) o juegos de `tracked-games.json` que empiezan por lo escrito (por título o por palabra, sin acentos); aparecen como panel bajo la cabecera y desaparecen 150 ms tras perder el foco (para que el toque llegue). `useRecentSearches` devuelve `{ recent, record }`.
- Ficha: cada fila de tienda muestra el precio normal tachado y «-N%» cuando hay `regularPrice`. Web: la tecla «/» enfoca el buscador.

## Actualizaciones por aire (app nativa de iPhone)
- `expo-updates` + EAS Update (cuenta gratuita de Expo). Workflows: `expo-init.yml` (una vez: crea el proyecto con el secreto `EXPO_TOKEN` y muestra el `projectId`; hay que copiarlo a `app.json` en `expo.extra.eas.projectId` y `expo.updates.url` = `https://u.expo.dev/<projectId>`) y `expo-update.yml` (tras cada cambio en `main` publica el JS en el canal `production`; sin `EXPO_TOKEN` o sin `projectId` no hace nada).
- La app descarga la actualización al abrirse y la aplica en el SIGUIENTE arranque. Solo llegan cambios de JS/recursos: iconos, permisos y módulos nativos exigen un .ipa nuevo y subir `version` (la `runtimeVersion` sigue a `version`).
- NO probado en un iPhone real. La firma gratuita sigue caducando a los 7 días.

## Estilo Apple (solo app de iPhone)
- `APPLE` en `src/theme/tokens.ts` (true en iOS nativo; en web solo con `?ios=1`, se recuerda en `sessionStorage`, útil para capturas de Playwright): paleta del sistema (`appleLight`/`appleDark`: negro OLED, tarjetas #1C1C1E, azul del sistema), radios 14/12/10, enlaces sin subrayar (`UNDERLINE`), buscador y país rellenos y sin borde, wordmark de 26 px. La web mantiene el diseño «estantería». Fase 1 hecha; pendientes: barra inferior con pestañas, títulos grandes que se contraen, ficha agrupada, háptica y desenfoque (requieren módulos nativos: .ipa nuevo).
