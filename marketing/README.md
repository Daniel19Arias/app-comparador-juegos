# Marketing

- `BRIEF-MUSE.md`: documento para pegar en Muse.
- `PLAN.md`: reparto, flujo semanal, calendario y métricas.
- `npm run marketing:pack`: ideas de vídeo con datos reales (Supabase, clave pública) → `marketing/out/AAAA-MM-DD/pack.md` y `pack.json`.
- `npm run marketing:clips`: graba clips verticales (≈13-15 s) de la web real para cada idea del pack: gancho a pantalla completa (tráiler del juego de Steam de fondo si lo hay; si no, la portada con zoom lento) con título, tienda y precio (≈3 s), después la app con zoom y círculo en el precio o en «Gratis», un rótulo fijo con el juego y la tienda, cierre con el logotipo y sin el enlace «Buscar en Instant Gaming» en los de ofertas. Tras cada clip imprime «tráiler: sí / no hay / error». Un tráiler es material de la editora del juego: puede dar reclamaciones de derechos en TikTok o YouTube. El pack trae `store`, `priceText` e `imageUrl` para eso (`--url=`, `--pack=`, `--android`). Hace falta Chromium (`npx playwright install chromium`).
- `exclude.json`: títulos en cuarentena que el pack no propone (Hogwarts Legacy hasta verificar el precio en la eShop).
- El pack descarta DLC (por título) y títulos que no estén en `data/tracked-games.json`, y pone primero los que están en su mínimo del historial de Gangazo.
- `marketing/out/` está en `.gitignore`.
