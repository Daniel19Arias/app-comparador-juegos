// Regenera assets/intro-light.mp4 e intro-dark.mp4 desde la animación en canvas (scripts/intro/entrada_app_v4.html).
// Fondo plano del color de la app (claro #F2F2F7 / oscuro #000), logo al 50 %, 1080x2340 (formato iPhone), 60 fps con
// desenfoque de movimiento (se calcula a 120 fps y se promedian 2 fotogramas) y 1,6x más rápida que la original.
// Requiere ffmpeg y Playwright con Chromium. Uso: node scripts/intro/render.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const SUB = 120, END = 3.2, SPEED = 1.6, HOLD = 0.2, SCALE = 0.5;
const VARIANTS = [
  { name: 'intro-light', bg: '#F2F2F7' },
  { name: 'intro-dark', bg: '#000000' },
];

async function render(b, { name, bg }) {
  const out = path.join(__dirname, '../../assets', name + '.mp4');
  const ff = spawn('ffmpeg', [
    '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(SUB), '-i', '-',
    '-vf', `tmix=frames=2,select='not(mod(n\\,2))',setpts=N/(60*TB),tpad=stop_mode=clone:stop_duration=${HOLD},format=yuv420p`,
    '-r', '60', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-movflags', '+faststart', '-an', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))); });
  const p = await b.newPage({ viewport: { width: 1080, height: 2340 } });
  await p.goto('file://' + path.join(__dirname, 'entrada_app_v4.html') + `?bg=${encodeURIComponent(bg)}&s=${SCALE}`);
  await p.evaluate(() => ready);
  const N = Math.ceil((END / SPEED) * SUB);
  for (let i = 0; i <= N; i++) {
    const d = await p.evaluate((t) => { frame(t); return document.getElementById('c').toDataURL('image/png'); }, Math.min((i / SUB) * SPEED, END));
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await p.close();
  await done;
  console.log(out, 'regenerado');
}

(async () => {
  const b = await chromium.launch();
  for (const v of VARIANTS) await render(b, v);
  await b.close();
})();
