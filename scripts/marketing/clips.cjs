/**
 * Graba clips verticales (390x844) de la web real para los vídeos: busca cada juego del pack y abre su ficha.
 * Uso:  npm run marketing:clips [-- --pack=marketing/out/AAAA-MM-DD/pack.json] [--url=https://...] [--android]
 * Salida: marketing/out/AAAA-MM-DD/clips/NN-juego.webm (sin audio; la voz y la música se añaden al editar).
 * Necesita Chromium de Playwright (npx playwright install chromium, o PW_CHROMIUM_PATH).
 */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || '').split('=')[1] || d;
const day = new Date().toISOString().slice(0, 10);
const pack = arg('pack', `marketing/out/${day}/pack.json`);
const base = arg('url', 'https://app-comparador-juegos.vercel.app');
const mode = (process.argv.includes('--android') ? 'android=1' : 'ios=1') + '&nointro=1';
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

/** Espera a que las imágenes terminen de cargar (con tope, para no colgarse si una CDN falla). */
async function settle(page) {
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(800);
}

/** Desplazamiento suave con la rueda (pasos pequeños), para que se lea en vídeo. */
async function smoothScroll(page, dy) {
  await page.mouse.move(195, 520); // la rueda actúa sobre lo que hay bajo el puntero
  for (let d = 0; d < dy; d += 24) {
    await page.mouse.wheel(0, 24);
    await page.waitForTimeout(16);
  }
}

/** Baja suave hasta dejar el texto cerca de la parte alta (top = px desde arriba). Si no aparece, no hace nada. */
async function scrollToText(page, re, top) {
  const loc = page.getByText(re).last();
  // La sección puede tardar en montarse (ofertas y gratis llegan por red).
  if (!(await loc.waitFor({ timeout: 10000 }).then(() => true).catch(() => false))) return;
  for (let i = 0; i < 40; i++) {
    const box = await loc.boundingBox().catch(() => null);
    if (!box || box.y <= top) return;
    await smoothScroll(page, Math.min(box.y - top, 240));
  }
}

(async () => {
  const ideas = JSON.parse(fs.readFileSync(pack, 'utf8'));
  const dir = path.join(path.dirname(pack), 'clips');
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  for (const [n, idea] of ideas.entries()) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-ES',
       serviceWorkers: 'block', recordVideo: { dir, size: { width: 390, height: 844 } } });
    const page = await ctx.newPage();
    // Diagnóstico de portadas: cuántas imágenes cargan y de qué hosts fallan.
    const imgOk = new Set();
    const imgBad = new Map();
    const host = (u) => { try { return new URL(u).host; } catch { return u; } };
    page.on('response', (r) => { if (r.request().resourceType() === 'image') (r.ok() ? imgOk.add(r.url()) : imgBad.set(host(r.url()), `HTTP ${r.status()}`)); });
    page.on('requestfailed', (r) => { if (r.resourceType() === 'image') imgBad.set(host(r.url()), r.failure()?.errorText || 'fallo'); });
    await page.addInitScript(() => { try { localStorage.setItem('onboarded.v1', '1'); } catch {} });
    // Círculo que se expande en cada toque, como en las grabaciones de pantalla del móvil.
    await page.addInitScript(() => {
      addEventListener('pointerdown', (e) => {
        const d = document.createElement('div');
        d.style.cssText = `position:fixed;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(0,0,0,.25);pointer-events:none;z-index:2147483647;transition:transform .5s ease-out,opacity .5s ease-out`;
        document.documentElement.appendChild(d);
        requestAnimationFrame(() => { d.style.transform = 'scale(1.9)'; d.style.opacity = '0'; });
        setTimeout(() => d.remove(), 600);
      }, true);
    });
    try {
      await page.goto(`${base}/?${mode}`);
      await settle(page);
      if (idea.kind === 'gratis') {
        // Baja suave hasta «Gratis esta semana» y se queda ahí con las portadas ya cargadas.
        await scrollToText(page, /Gratis esta semana/i, 120);
        await settle(page);
        await page.waitForTimeout(9000);
      } else {
        const box = page.getByRole('textbox').first();
        await box.click();
        await box.pressSequentially(idea.game, { delay: 90 });
        await box.press('Enter');
        await page.waitForTimeout(4000);
        await settle(page); // portadas de los resultados
        await page.waitForTimeout(3000);
        await page.getByText(idea.game, { exact: false }).first().click().catch(() => {});
        await page.waitForTimeout(1500);
        await settle(page); // cabecera de la ficha con portada y precio
        await page.waitForTimeout(4500);
        // Ficha: «Dónde comprarlo» y, si lo hay, el historial, con pausa para leer cada uno.
        await scrollToText(page, /Dónde comprarlo/i, 140);
        await page.waitForTimeout(4500);
        // Sin historial sale «Aún no hay historial» y el plano quedaría vacío.
        if (!(await page.getByText(/Aún no hay historial/i).count())) {
          await scrollToText(page, /Historial de precios/i, 140);
          await page.waitForTimeout(5000);
        }
      }
    } catch (e) {
      console.warn(`Clip ${n + 1} (${idea.game}):`, String(e).split('\n')[0]);
    }
    console.log(`  portadas: ${imgOk.size} cargadas${imgBad.size ? `; FALLAN → ${[...imgBad].map(([h, e]) => `${h} (${e})`).join(', ')}` : ''}`);
    const video = page.video();
    await ctx.close();
    const out = path.join(dir, `${String(n + 1).padStart(2, '0')}-${slug(idea.game)}.webm`);
    fs.renameSync(await video.path(), out);
    console.log(out);
  }
  await browser.close();
})();
