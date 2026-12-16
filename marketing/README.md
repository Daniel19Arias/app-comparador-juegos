# Marketing

- `BRIEF-MUSE.md`: documento para pegar en Muse.
- `PLAN.md`: reparto, flujo semanal, calendario y métricas.
- `npm run marketing:pack`: ideas de vídeo con datos reales (Supabase, clave pública) → `marketing/out/AAAA-MM-DD/pack.md` y `pack.json`.
- `npm run marketing:clips`: graba clips verticales de la web real para cada idea del pack (`--url=`, `--pack=`, `--android`). Hace falta Chromium (`npx playwright install chromium`).
- `marketing/out/` está en `.gitignore`.
