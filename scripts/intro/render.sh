#!/usr/bin/env bash
# Regenera assets/intro.mp4 desde la animación en canvas (scripts/intro/entrada_app_v4.html).
# Requiere ffmpeg y Playwright con Chromium. Uso: bash scripts/intro/render.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
TMP=$(mktemp -d)
node -e "
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  await p.goto('file://' + process.cwd() + '/scripts/intro/entrada_app_v4.html');
  await p.evaluate(() => ready);
  const FPS = 30, END = 3.2, N = Math.round(END * FPS);
  for (let i = 0; i <= N; i++) {
    const d = await p.evaluate((t) => { frame(t); return document.getElementById('c').toDataURL('image/png'); }, Math.min(i / FPS, END));
    require('fs').writeFileSync('$TMP/f' + String(i).padStart(3, '0') + '.png', Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close();
})();"
ffmpeg -loglevel error -y -framerate 30 -i "$TMP/f%03d.png" -vf "tpad=stop_mode=clone:stop_duration=0.5,format=yuv420p" -c:v libx264 -preset slow -crf 17 -movflags +faststart -an assets/intro.mp4
echo "assets/intro.mp4 regenerado"
