// Regenera assets/intro.mp4 desde la animación en canvas (scripts/intro/entrada_app_v4.html).
// 720x1560 (formato del iPhone), 60 fps con desenfoque de movimiento: se calcula a 180 fps y se promedian 3 fotogramas.
// Requiere ffmpeg y Playwright con Chromium. Uso: node scripts/intro/render.cjs
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const SUB = 180, END = 3.2, HOLD = 0.5;
(async () => {
  const out = path.join(__dirname, '../../assets/intro.mp4');
  const ff = spawn('ffmpeg', [
    '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(SUB), '-i', '-',
    '-vf', `tmix=frames=3,select='not(mod(n\\,3))',setpts=N/(60*TB),tpad=stop_mode=clone:stop_duration=${HOLD},format=yuv420p`,
    '-r', '60', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-movflags', '+faststart', '-an', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))); });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 720, height: 1560 } });
  await p.goto('file://' + path.join(__dirname, 'entrada_app_v4.html'));
  await p.evaluate(() => ready);
  const N = Math.round(END * SUB);
  for (let i = 0; i <= N; i++) {
    const d = await p.evaluate((t) => { frame(t); return document.getElementById('c').toDataURL('image/png'); }, Math.min(i / SUB, END));
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await b.close();
  await done;
  console.log('assets/intro.mp4 regenerado');
})();
