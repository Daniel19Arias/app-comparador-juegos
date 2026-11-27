# Mejoras

Uso personal (sin dominio ni tiendas de apps). Orden: de más fácil a más difícil. Tachar al terminar.

## Hecho
- [x] ~~Mínimo histórico en ficha, tarjetas y filas~~
- [x] ~~Gráfico de historial rediseñado~~
- [x] ~~Juegos destacados (Fable, The Witcher 4)~~
- [x] ~~PWA instalable (manifest, service worker, iconos, fuentes)~~
- [x] ~~Arreglo de la cabecera en móvil (zona segura)~~
- [x] ~~Rendimiento: resultados progresivos, caché larga, imágenes pequeñas~~

## Pendiente (de fácil a difícil)
1. [ ] **Limpieza**: borrar ramas remotas ya fusionadas y la función `ps-discover` de Supabase (esta, a mano desde el panel).
2. [ ] **Más juegos con historial**: añadir tus juegos a `data/tracked-games.json` (necesito la lista, o salen de tus favoritos). Más historial = más insignias de mínimo.
3. [ ] **Compartir un juego**: botón en `/juego/[key]` que comparte el enlace directo (Web Share API, con copiar al portapapeles de reserva).
4. [ ] **Pulido de uso diario**: recordar orden y filtros entre sesiones; avisar cuando se ven precios guardados sin red; historial de búsquedas visible.
5. [ ] **Proteger `store-proxy`**: desplegar la versión del repo que exige la cabecera `apikey`; comprobar una búsqueda y volver a la permisiva si falla.
6. [ ] **Probar la app nativa**: `npm start` + Expo Go; guardar un favorito y un aviso, cerrar y reabrir.
7. [ ] **Lista de deseos con precio objetivo**: «avísame si baja de X €» o «al llegar al mínimo histórico»; reutiliza avisos e `isHistoricLow`.
8. [ ] **Avisos push de bajada de precio**: notificación al móvil cuando un juego baje, comprobada tras la ingesta (cada 12 h). Sin cuentas: un token de dispositivo. Depende del punto 7.

## Descartado o bloqueado
- Dominio propio, SEO estático, política de privacidad, publicación en tiendas: no hacen falta para uso personal.
- Instant Gaming / G2A: decisión de no scrapear; sin afiliación no se añaden.
- Novedades de Xbox y Epic: el entorno de desarrollo no llega a esos hosts; solo verificable desde tu máquina.
- PlayStation: sin API pública.
