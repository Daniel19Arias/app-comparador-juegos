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
const mode = process.argv.includes('--android') ? 'android=1' : 'ios=1';
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

(async () => {
  const ideas = JSON.parse(fs.readFileSync(pack, 'utf8'));
  const dir = path.join(path.dirname(pack), 'clips');
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  for (const [n, idea] of ideas.entries()) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-ES', serviceWorkers: 'block', recordVideo: { dir, size: { width: 390, height: 844 } } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { try { localStorage.setItem('onboarded.v1', '1'); } catch {} });
    try {
      await page.goto(`${base}/?${mode}`);
      await page.waitForTimeout(2500);
      if (idea.kind === 'gratis') {
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(3500);
      } else {
        const box = page.getByRole('textbox').first();
        await box.click();
        await box.pressSequentially(idea.game, { delay: 90 });
        await box.press('Enter');
        await page.waitForTimeout(6500);
        await page.getByText(idea.game, { exact: false }).first().click().catch(() => {});
        await page.waitForTimeout(5000);
        // Ficha: portada y precio arriba; después «Dónde comprarlo» y el historial.
        await page.mouse.wheel(0, 450);
        await page.waitForTimeout(2500);
        await page.mouse.wheel(0, 550);
        await page.waitForTimeout(2500);
      }
    } catch (e) {
      console.warn(`Clip ${n + 1} (${idea.game}):`, String(e).split('\n')[0]);
    }
    const video = page.video();
    await ctx.close();
    const out = path.join(dir, `${String(n + 1).padStart(2, '0')}-${slug(idea.game)}.webm`);
    fs.renameSync(await video.path(), out);
    console.log(out);
  }
  await browser.close();
})();
