# Plan de difusión — Gangazo

## Reparto
| Quién | Hace |
|---|---|
| **Claude Code (yo)** | Código y automatización: pack diario con datos reales, grabación de clips de la app, texto del README/repo, medición, y cualquier herramienta que haga falta |
| **Muse** | Creatividad: guiones, ganchos, pies, hashtags, calendario y análisis de qué funciona |
| **Daniel** | Voz/cara (si quiere), edición final, publicar, contestar comentarios, verificar el precio en la tienda antes de subir |

Regla: se automatiza la **producción** (datos + clips + borradores). La publicación y los comentarios son manuales para cuidar las cuentas. (Pendiente de decidir por Daniel: subida automática con su OK previo en cada vídeo; de momento, manual.)

## Flujo semanal (≈1 h)
1. `npm run marketing:pack` → `marketing/out/AAAA-MM-DD/pack.md` (ideas con datos reales).
2. Pegar `pack.md` a Muse → guiones y pies pulidos.
3. `npm run marketing:clips` → clips de pantalla de la app (`clips/*.webm`).
4. Editar (voz + subtítulos + música) y programar 3–4 vídeos/semana.
5. Verificar el precio en la tienda antes de publicar.
6. Los viernes: mirar métricas y pasárselas a Muse.

## Calendario de 4 semanas
| Semana | Foco | Qué se publica |
|---|---|---|
| 1 | Base y arranque | Descripción y topics del repo; biografías con web y GitHub; 3 vídeos (gratis del jueves, mejor oferta, mínimo histórico). Sin posts en comunidades todavía |
| 2 | Ritmo + comunidades | 4 vídeos; ahora sí posts en Reddit y Chollometro (con vídeos ya publicados que enlazar), Discord y Telegram; primera idea de serie de Muse |
| 3 | Repetir lo que va | Duplicar el formato con más visitas; 4 vídeos, uno de ellos respondiendo un comentario real; probar «comparo X en 6 tiendas» |
| 4 | Decidir | Análisis de 10–12 vídeos (Muse + métricas). Preparar el correo a Instant Gaming (aviso 10-feb) |

Semanas siguientes: 3–4 vídeos fijos (lunes oferta, jueves gratis, sábado comparativa) y 1 al mes respondiendo un comentario.

### Reglas de producción
- **Vídeo de gratis:** se graba y publica el mismo jueves (Epic rota a las 16:00 UTC). El resto de vídeos se puede dejar programado el fin de semana anterior.
- **Respuesta a comentario:** 1 vídeo a la semana contestando un comentario real (en la semana 1 aún no habrá).
- **Revisión de precios el día de publicar:** antes de subir cualquier vídeo, abrir la tienda y comprobar que la oferta sigue. Si caducó, no se publica o se cambia el guion.
- **Decisiones por señal, no por fecha:** Google Play (25 €) y la serie para devs sobre el repo se deciden cuando haya señal clara (descargas/visitas crecientes), no porque llegue la semana 4.

## Métricas (viernes)
- Web: visitas y origen (Vercel Analytics). App: dispositivos nuevos (`app_pings`). Descargas de `app-latest` (GitHub). Clics de afiliado (panel de Instant Gaming).
- Por vídeo: vistas, % visto hasta el final, clics en el enlace del perfil.
- Regla de decisión: si un formato no sube tras 8–10 vídeos, se cambia; si uno destaca, se repite.

## Lecciones de los primeros 8 reels (17–20 dic 2026, Metricool)
Muestra pequeña: sugiere, no demuestra. Mediana 1.388 vistas en Instagram; en TikTok los mismos vídeos sacan ~10 veces menos (1–184).
- **Gancho «¿Vale la pena X GRATIS?»**: PlateUp! (1.950 vistas, 49 compartidos) y My Time at Sandrock (1.530) frente a 596 de media en los gratis sin pregunta.
- **Listas de ofertas de Steam con precios concretos**: Top 5 al -90 % (2.192 vistas, 19 guardados) y 5 joyas (1.582).
- **Peor rendimiento**: el vídeo de presentación de la app (238 vistas), Skull and Bones (192) y 1000xRESIST (351).
- **Decisión (21 dic):** hacer 2–3 reels más de ofertas de Steam con el gancho «¿Vale la pena…?» y dejar de lado el vídeo de presentación de la app. Revisar el viernes con los números nuevos.

## Cuándo pasar a hablar del repo
Cuando haya señal clara (p. ej. ≥1.000 seguidores o vídeos con ≥5.000 vistas de forma repetida), igual que la decisión de Google Play. Serie aparte «cómo hice una app con IA», dirigida a devs, sin dejar la de ofertas.

## Pendientes de Daniel
- Descripción y topics del repo en GitHub.
- Crear/ordenar las cuentas (TikTok, Reels, Shorts) y poner la web y el GitHub en la biografía.
- Ejecutar `limpiar-ramas.sh` (limpieza de ramas).
