/**
 * Graba clips verticales (390x844) de la web real para los vídeos, de 15-20 s y con ritmo:
 *   0-2,5 s  portada del juego a pantalla completa con rótulo (título, tienda y precio)
 *   después  la app como prueba: búsqueda → ficha con zoom y círculo en el precio (o «Gratis esta semana» con zoom en «Gratis»)
 * Un rótulo con el juego y la tienda queda abajo durante toda la parte de la app. En los clips de ofertas se oculta el
 * enlace «Buscar en Instant Gaming». Los textos grandes y la voz se añaden al editar (CapCut).
 * Uso:  npm run marketing:clips [-- --pack=marketing/out/AAAA-MM-DD/pack.json] [--url=https://...] [--android]
 * Salida: marketing/out/AAAA-MM-DD/clips/NN-juego.webm (sin audio).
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
const COVER_MS = 2500; // tiempo mínimo de la portada a pantalla completa

/** Se ejecuta DENTRO de la página en cada navegación: portada, rótulo, zoom, círculo, toques y Instant Gaming oculto. */
function pageKit({ idea, hideIG }) {
  // Al ejecutarse este script, <html> puede no existir todavía: se espera a que aparezca.
  if (!document.documentElement) {
    const mo = new MutationObserver(() => { if (document.documentElement) { mo.disconnect(); pageKit({ idea, hideIG }); } });
    mo.observe(document, { childList: true });
    return;
  }
  const root = document.documentElement;
  const mk = (css, html = '') => { const d = document.createElement('div'); d.style.cssText = css; d.innerHTML = html; return d; };
  const FONT = 'Archivo,system-ui,-apple-system,Segoe UI,sans-serif';
  const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const style = document.createElement('style');
  style.textContent = `@keyframes clipPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.07);opacity:.85}}` + (hideIG ? `[aria-label*="Instant Gaming"]{display:none!important}` : '');
  root.appendChild(style);

  // Portada a pantalla completa: imagen nítida sobre su versión desenfocada, y debajo título, tienda y precio.
  const cover = mk(`position:fixed;inset:0;z-index:2147483646;background:#0b0b10;overflow:hidden;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:22px;padding:28px;font-family:${FONT};transition:opacity .35s ease`);
  const img = idea.imageUrl ? `<div style="position:absolute;inset:-40px;background:url('${esc(idea.imageUrl)}') center/cover;filter:blur(30px) brightness(.5)"></div><img src="${esc(idea.imageUrl)}" style="position:relative;width:100%;max-height:46%;object-fit:contain;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.6)" onerror="this.style.display='none'">` : '';
  cover.innerHTML =
    img +
    `<div style="position:relative;text-align:center;color:#fff;font-size:${idea.game.length > 28 ? 36 : 46}px;line-height:1.05;font-weight:800;letter-spacing:-1px;text-shadow:0 3px 18px rgba(0,0,0,.7)">${esc(idea.game)}</div>` +
    `<div style="position:relative;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">` +
    (idea.store ? `<span style="background:#fff;color:#111;font-weight:800;font-size:22px;padding:8px 16px;border-radius:999px">${esc(idea.store)}</span>` : '') +
    (idea.priceText ? `<span style="background:#FFD60A;color:#111;font-weight:800;font-size:30px;padding:8px 20px;border-radius:999px">${esc(idea.priceText)}</span>` : '') +
    `</div>`;
  root.appendChild(cover);
  window.__coverAt = performance.now();

  // Rótulo fijo con el juego y la tienda (parte inferior, sobre la barra de pestañas).
  const banner = mk(`position:fixed;left:12px;right:12px;bottom:14px;z-index:2147483645;background:rgba(0,0,0,.78);color:#fff;border-radius:16px;padding:11px 14px;display:none;align-items:center;gap:10px;font-family:${FONT};pointer-events:none`,
    `<span style="flex:1;font-size:21px;font-weight:800;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(idea.game)}</span>` +
    (idea.store ? `<span style="background:#fff;color:#111;font-weight:800;font-size:15px;padding:5px 11px;border-radius:999px">${esc(idea.store)}</span>` : ''));
  root.appendChild(banner);

  let ring = null;
  const appRoot = () => document.getElementById('root') || document.body.firstElementChild;
  window.__clip = {
    coverLeft: () => Math.max(0, 2500 - (performance.now() - window.__coverAt)),
    hideCover: () => { cover.style.opacity = '0'; setTimeout(() => cover.remove(), 400); banner.style.display = 'flex'; },
    /** Zoom: lleva el centro (cx,cy) del elemento a (195,300) con escala s, y rodea el elemento con un círculo. */
    zoom: (cx, cy, w, h, s) => {
      const el = appRoot();
      if (!el) return;
      el.style.transformOrigin = '0 0';
      el.style.transition = 'transform .65s cubic-bezier(.2,.8,.2,1)';
      el.style.transform = `translate(${195 - s * cx}px,${300 - s * cy}px) scale(${s})`;
      setTimeout(() => {
        ring = mk(`position:fixed;left:${195 - (w * s) / 2 - 14}px;top:${300 - (h * s) / 2 - 8}px;width:${w * s + 28}px;height:${h * s + 16}px;border:5px solid #FFD60A;border-radius:${Math.min(40, (h * s + 16) / 2)}px;box-shadow:0 0 0 3px rgba(0,0,0,.35),0 0 26px rgba(255,214,10,.8);z-index:2147483644;pointer-events:none;animation:clipPulse .9s ease-in-out infinite`);
        root.appendChild(ring);
      }, 560);
    },
    unzoom: () => {
      const el = appRoot();
      if (ring) { ring.remove(); ring = null; }
      if (el) { el.style.transition = 'transform .5s ease'; el.style.transform = 'none'; }
    },
  };

  // Círculo que se expande en cada toque, como en las grabaciones de pantalla del móvil.
  addEventListener('pointerdown', (e) => {
    const d = mk(`position:fixed;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid rgba(0,0,0,.25);pointer-events:none;z-index:2147483647;transition:transform .5s ease-out,opacity .5s ease-out`);
    root.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = 'scale(1.9)'; d.style.opacity = '0'; });
    setTimeout(() => d.remove(), 600);
  }, true);
}

/** Espera a que las imágenes terminen de cargar, con tope corto para no frenar el ritmo si una CDN falla. */
async function settle(page, ms = 2500) {
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: ms }).catch(() => {});
}

const rx = (text) => new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s')}\\s*$`, 'i');

/** Caja (px de la ventana) del primer elemento visible con ese texto exacto cuyo centro cae entre yMin e yMax. */
async function visibleBox(page, re, yMin, yMax) {
  const all = await page.getByText(re).all();
  let best = null;
  for (const l of all) {
    if (!(await l.isVisible().catch(() => false))) continue;
    const b = await l.boundingBox().catch(() => null);
    if (!b) continue;
    const cy = b.y + b.height / 2;
    if (cy < yMin || cy > yMax) continue;
    if (!best || b.y < best.y) best = b;
  }
  return best;
}

/** Zoom con círculo sobre una caja y vuelta a la normalidad; los tiempos dan ritmo sin esperas de más. */
async function zoomOn(page, box, scale, holdMs) {
  if (!box) return false;
  await page.evaluate(([cx, cy, w, h, s]) => window.__clip.zoom(cx, cy, w, h, s), [box.x + box.width / 2, box.y + box.height / 2, box.width, box.height, scale]);
  await page.waitForTimeout(700 + holdMs);
  await page.evaluate(() => window.__clip.unzoom());
  await page.waitForTimeout(550);
  return true;
}

/** Desplazamiento suave y corto (≈0,6 s) hasta dejar el texto cerca de la parte alta. */
async function scrollTo(page, re, margin = 110) {
  const loc = page.getByText(re).last();
  if (!(await loc.waitFor({ timeout: 8000 }).then(() => true).catch(() => false))) return false;
  await loc.evaluate((el, m) => { el.style.scrollMarginTop = `${m}px`; el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, margin);
  await page.waitForTimeout(700);
  return true;
}

(async () => {
  const ideas = JSON.parse(fs.readFileSync(pack, 'utf8'));
  const dir = path.join(path.dirname(pack), 'clips');
  fs.mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  for (const [n, idea] of ideas.entries()) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-ES', serviceWorkers: 'block', recordVideo: { dir, size: { width: 390, height: 844 } } });
    const page = await ctx.newPage();
    await page.addInitScript(() => { try { localStorage.setItem('onboarded.v1', '1'); } catch {} });
    await page.addInitScript(pageKit, { idea: { ...idea, game: idea.game || '' }, hideIG: idea.kind !== 'gratis' });
    // Diagnóstico de portadas: cuántas imágenes cargan y de qué hosts fallan.
    const imgOk = new Set();
    const imgBad = new Map();
    const host = (u) => { try { return new URL(u).host; } catch { return u; } };
    page.on('response', (r) => { if (r.request().resourceType() === 'image') (r.ok() ? imgOk.add(r.url()) : imgBad.set(host(r.url()), `HTTP ${r.status()}`)); });
    page.on('requestfailed', (r) => { if (r.resourceType() === 'image') imgBad.set(host(r.url()), r.failure()?.errorText || 'fallo'); });
    try {
      await page.goto(`${base}/?${mode}`);
      // La app carga detrás de la portada; se quita cuando ya pasó el tiempo mínimo.
      await page.getByRole('textbox').first().waitFor({ timeout: 15000 });
      await page.waitForTimeout(await page.evaluate(() => window.__clip.coverLeft()));
      await page.evaluate(() => window.__clip.hideCover());
      await page.waitForTimeout(400);

      if (idea.kind === 'gratis') {
        // «Gratis esta semana» con zoom y círculo en «Gratis».
        if (await scrollTo(page, /Gratis esta semana/i, 120)) {
          await settle(page, 1500);
          const head = await visibleBox(page, /Gratis esta semana/i, 0, 400);
          const pill = await visibleBox(page, /^\s*Gratis\s*$/i, (head?.y ?? 100) + 20, 500);
          await zoomOn(page, pill, 2.2, 2400);
        }
        await page.waitForTimeout(5500);
      } else {
        const box = page.getByRole('textbox').first();
        await box.click();
        await box.pressSequentially(idea.game, { delay: 35 });
        await box.press('Enter');
        await page.getByText('Relevancia').first().waitFor({ timeout: 10000 }).catch(() => {});
        await settle(page);
        await page.waitForTimeout(500);
        // `body`: el rótulo del clip también lleva el título y no debe contar como resultado.
        await page.locator('body').getByText(idea.game, { exact: false }).first().click().catch(() => {});
        await page.getByText('Dónde comprarlo').first().waitFor({ timeout: 10000 }).catch(() => {});
        await settle(page, 1500);
        await page.waitForTimeout(400);
        // Zoom con círculo en el precio de la cabecera de la ficha.
        if (idea.priceText) await zoomOn(page, await visibleBox(page, rx(idea.priceText), 60, 420), 1.8, 2000);
        // Después, «Dónde comprarlo» (sin Instant Gaming: está oculto).
        if (await scrollTo(page, /Dónde comprarlo/i, 110)) await page.waitForTimeout(3000);
        await page.waitForTimeout(600);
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
