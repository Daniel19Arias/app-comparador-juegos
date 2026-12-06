# Mejoras

Uso personal (sin dominio ni tiendas de apps). Orden: de más fácil a más difícil. Tachar al terminar.

## Hecho
- [x] ~~Mínimo histórico en ficha, tarjetas y filas~~
- [x] ~~Gráfico de historial rediseñado~~
- [x] ~~Juegos destacados (Fable, The Witcher 4)~~
- [x] ~~PWA instalable (manifest, service worker, iconos, fuentes)~~
- [x] ~~Arreglo de la cabecera en móvil (zona segura)~~
- [x] ~~Rendimiento: resultados progresivos, caché larga, imágenes pequeñas~~
- [x] ~~Juegos gratis sin huecos al rotar Epic (se guarda el ya anunciado)~~
- [x] ~~Rediseño «estantería de juegos» (inicio, resultados, Novedades, ficha y gráfico)~~
- [x] ~~Sección «Con Amazon Prime» (lista manual `data/prime.json` + aviso semanal los viernes)~~
- [x] ~~Novedades: el hype de un juego ya salido se apaga y los salidos manuales caducan a los 45 días~~

## Pendiente (de fácil a difícil)
1. [ ] **Limpieza**: borrar ramas remotas ya fusionadas y la función `ps-discover` de Supabase (esta, a mano desde el panel).
2. [ ] **Más juegos con historial**: añadir tus juegos a `data/tracked-games.json` (necesito la lista, o salen de tus favoritos). Más historial = más insignias de mínimo.
3. [x] ~~**Mínimos por periodo**: «mínimo del último año / 3 meses» además del de siempre, en la ficha y la insignia (idea de ITAD y SteamDB). Usa el historial que ya hay.~~
4. [x] ~~**Cuántas veces ha bajado**: «ha bajado 4 veces; precio típico en oferta 14,99 €» en la ficha (idea de Deku Deals).~~
5. [x] ~~**Compartir un juego**: botón en `/juego/[key]` que comparte el enlace directo (Web Share API, con copiar al portapapeles de reserva).~~
6. [x] ~~**Pulido de uso diario**: orden y «ocultar extras» recordados entre sesiones; aviso «Sin conexión» cuando no hay red.~~ (Queda descartado el historial de búsquedas visible: no encaja con el inicio limpio.)
7. [ ] **Proteger `store-proxy`**: desplegar la versión del repo que exige la cabecera `apikey`; comprobar una búsqueda y volver a la permisiva si falla.
8. [ ] **Probar la app nativa**: `npm start` + Expo Go; guardar un favorito y un aviso, cerrar y reabrir.
9. [ ] **Importar la wishlist de Steam**: pegar la URL de un perfil público y cargar la lista en los favoritos (idea de ITAD).
10. [ ] **Estado por juego**: «lo quiero» / «lo tengo» / «comprado», para no recibir avisos de lo que ya tienes (idea de Deku Deals).
11. [ ] **Lista de deseos con reglas de aviso**: «baja de X €», «llega al mínimo histórico», «-N % o más»; reutiliza avisos e `isHistoricLow` (idea de ITAD).
12. [ ] **Avisos push de bajada de precio**: notificación al móvil cuando un juego baje, comprobada tras la ingesta (cada 12 h). Sin cuentas: un token de dispositivo. Depende de los puntos 10 y 11.

## Descartado o bloqueado
- Dominio propio, SEO estático, política de privacidad, publicación en tiendas: no hacen falta para uso personal.
- Instant Gaming / G2A: decisión de no scrapear; sin afiliación no se añaden.
- Novedades de Xbox y Epic: el entorno de desarrollo no llega a esos hosts; solo verificable desde tu máquina.
- PlayStation: sin API pública.
