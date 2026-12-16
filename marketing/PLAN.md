# Plan de difusión — Gangazo

## Reparto
| Quién | Hace |
|---|---|
| **Claude Code (yo)** | Código y automatización: pack diario con datos reales, grabación de clips de la app, texto del README/repo, medición, y cualquier herramienta que haga falta |
| **Muse** | Creatividad: guiones, ganchos, pies, hashtags, calendario y análisis de qué funciona |
| **Daniel** | Voz/cara (si quiere), edición final, publicar, contestar comentarios, verificar el precio en la tienda antes de subir |

Regla: se automatiza la **producción** (datos + clips + borradores). La publicación y los comentarios son manuales para cuidar las cuentas.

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
| 1 | Base y arranque | Descripción y topics del repo; biografías con web y GitHub; primer post en Reddit/Chollometro; 3 vídeos (gratis del jueves, mejor oferta, mínimo histórico) |
| 2 | Ritmo | 4 vídeos; posts en Discord/Telegram; responder todo; primera idea de serie de Muse |
| 3 | Repetir lo que va | Duplicar el formato con más visitas; 4 vídeos; probar un directo corto o un «comparo X en 6 tiendas» |
| 4 | Decidir | Análisis de 10–12 vídeos; ¿Play Store (25 €)? ¿serie para devs sobre el repo? Preparar el correo a Instant Gaming (aviso 10-feb) |

Semanas siguientes: 3–4 vídeos fijos (lunes oferta, jueves gratis, sábado comparativa).

## Métricas (viernes)
- Web: visitas y origen (Vercel Analytics). App: dispositivos nuevos (`app_pings`). Descargas de `app-latest` (GitHub). Clics de afiliado (panel de Instant Gaming).
- Por vídeo: vistas, % visto hasta el final, clics en el enlace del perfil.
- Regla de decisión: si un formato no sube tras 8–10 vídeos, se cambia; si uno destaca, se repite.

## Cuándo pasar a hablar del repo
Cuando haya señal clara (p. ej. ≥1.000 seguidores o vídeos con ≥5.000 vistas de forma repetida). Serie aparte «cómo hice una app con IA», dirigida a devs, sin dejar la de ofertas.

## Pendientes de Daniel
- Descripción y topics del repo en GitHub.
- Crear/ordenar las cuentas (TikTok, Reels, Shorts) y poner la web y el GitHub en la biografía.
- Ejecutar `limpiar-ramas.sh` (limpieza de ramas).
