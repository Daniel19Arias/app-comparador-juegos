/**
 * Graba clips verticales (390x844) de la web real para los vídeos, de 15-20 s y con ritmo:
 *   0-3 s    gancho a pantalla completa: tráiler del juego de fondo (Steam; sin él, la portada con zoom lento) con título, tienda y precio
 *   después  la app como prueba: búsqueda → ficha con zoom y círculo en el precio (o «Gratis esta semana» con zoom en «Gratis»)
 *   final    cierre con el logotipo de Gangazo (≈ 13-15 s en total)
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
const logoFile = path.join(__dirname, '..', '..', 'assets', 'brand-mark.png');
const logo = fs.existsSync(logoFile) ? `data:image/png;base64,${fs.readFileSync(logoFile).toString('base64')}` : null;
const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Tráiler corto del juego para el gancho: el del propio juego en Steam (appdetails, público). Se saca el appid de la portada
 * de Steam o, si no, buscando el título exacto. Devuelve la URL HLS (o mp4/webm) o null: sin tráiler el clip usa la portada.
 */
async function findTrailer(idea) {
  if (idea.trailerUrl) return idea.trailerUrl;
  try {
    let appid = (idea.imageUrl || '').match(/steam\/apps\/(\d+)\//)?.[1];
    if (!appid) {
      const r = await fetch(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(idea.game)}&cc=es&l=spanish`);
      const hit = ((await r.json()).items || []).find((i) => norm(i.name) === norm(idea.game));
      appid = hit && String(hit.id);
    }
    if (!appid) return null;
    const d = await (await fetch(`https://store.steampowered.com/api/appdetails?appids=${appid}&filters=movies`)).json();
    const m = d?.[appid]?.data?.movies?.[0];
    return m?.mp4?.max || m?.mp4?.['480'] || m?.webm?.max || m?.hls_h264 || null;
  } catch {
    return null;
  }
}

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
  style.textContent = `@keyframes clipPulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.07);opacity:.85}}@keyframes clipKB{from{transform:scale(1)}to{transform:scale(1.16)}}` + (hideIG ? `[aria-label*="Instant Gaming"]{display:none!important}` : '');
  root.appendChild(style);

  // Gancho a pantalla completa: tráiler de fondo si lo hay (si no, la portada con zoom lento) y encima título, tienda y precio.
  const cover = mk(`position:fixed;inset:0;z-index:2147483646;background:#0b0b10;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:20px;padding:28px 28px 120px;font-family:${FONT};transition:opacity .35s ease`);
  const url = esc(idea.imageUrl);
  const media = idea.imageUrl
    ? `<div style="position:absolute;inset:-40px;background:url('${url}') center/cover;filter:blur(30px) brightness(.5)"></div><img src="${url}" style="position:absolute;left:0;top:14%;width:100%;object-fit:contain;border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.6)" onerror="this.style.display='none'">`
    : '';
  const vid = idea.trailerUrl ? `<video id="clipVid" muted playsinline loop style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s"></video>` : '';
  cover.innerHTML =
    `<div style="position:absolute;inset:0;animation:clipKB 3.4s ease-out forwards">${media}${vid}</div>` +
    `<div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.25) 0%,rgba(0,0,0,0) 30%,rgba(0,0,0,.8) 78%)"></div>` +
    `<div style="position:relative;text-align:center;color:#fff;font-size:${idea.game.length > 28 ? 38 : 48}px;line-height:1.05;font-weight:800;letter-spacing:-1px;text-shadow:0 3px 18px rgba(0,0,0,.8)">${esc(idea.game)}</div>` +
    `<div style="position:relative;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center">` +
    (idea.store ? `<span style="background:#fff;color:#111;font-weight:800;font-size:22px;padding:8px 16px;border-radius:999px">${esc(idea.store)}</span>` : '') +
    (idea.priceText ? `<span style="background:#FFD60A;color:#111;font-weight:800;font-size:30px;padding:8px 20px;border-radius:999px">${esc(idea.priceText)}</span>` : '') +
    `</div>`;
  root.appendChild(cover);
  window.__coverAt = performance.now();
  window.__trailer = 'no';
  if (idea.trailerUrl) {
    const v = cover.querySelector('#clipVid');
    // HLS nativo (Chromium reciente y Safari). Salta los primeros segundos (logos) y solo se muestra si de verdad reproduce.
    v.addEventListener('loadedmetadata', () => { try { v.currentTime = Math.min(5, (v.duration || 10) * 0.3); } catch {} }, { once: true });
    v.addEventListener('playing', () => { v.style.opacity = '1'; window.__trailer = 'sí'; }, { once: true });
    v.addEventListener('error', () => { window.__trailer = 'error'; });
    v.src = idea.trailerUrl;
    v.play().catch(() => { window.__trailer = 'bloqueado'; });
  }

  // Rótulo fijo con el juego y la tienda (parte inferior, sobre la barra de pestañas).
  const banner = mk(`position:fixed;left:12px;right:12px;bottom:14px;z-index:2147483645;background:rgba(0,0,0,.78);color:#fff;border-radius:16px;padding:11px 14px;display:none;align-items:center;gap:10px;font-family:${FONT};pointer-events:none`,
    `<span style="flex:1;font-size:21px;font-weight:800;line-height:1.1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(idea.game)}</span>` +
    (idea.store ? `<span style="background:#fff;color:#111;font-weight:800;font-size:15px;padding:5px 11px;border-radius:999px">${esc(idea.store)}</span>` : ''));
  root.appendChild(banner);

  let ring = null;
  const appRoot = () => document.getElementById('root') || document.body.firstElementChild;
  window.__clip = {
    coverLeft: () => Math.max(0, 2800 - (performance.now() - window.__coverAt)),
    trailerState: () => window.__trailer,
    /** Cierre: logotipo de Gangazo y la llamada a la acción. */
    outro: () => {
      banner.style.display = 'none';
      const o = mk(`position:fixed;inset:0;z-index:2147483647;background:linear-gradient(160deg,#0b1d4a,#050b1f);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;font-family:${FONT};color:#fff;opacity:0;transition:opacity .25s ease`,
        (idea.logo ? `<img src="${idea.logo}" style="width:150px;height:150px;border-radius:34px;box-shadow:0 14px 40px rgba(0,0,0,.5)">` : '') +
        `<div style="font-size:54px;font-weight:800;letter-spacing:-1.5px">Gangazo</div>` +
        `<div style="font-size:22px;font-weight:600;opacity:.9;text-align:center;padding:0 30px">Compara el precio en 6 tiendas<br>Enlace en mi perfil</div>`);
      root.appendChild(o);
      requestAnimationFrame(() => { o.style.opacity = '1'; });
    },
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
    const trailerUrl = await findTrailer(idea);
    await page.addInitScript(pageKit, { idea: { ...idea, game: idea.game || '', trailerUrl, logo }, hideIG: idea.kind !== 'gratis' });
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
      console.log(`  tráiler: ${trailerUrl ? await page.evaluate(() => window.__clip.trailerState()) : 'no hay (portada con zoom)'}`);
      await page.evaluate(() => window.__clip.hideCover());
      await page.waitForTimeout(400);

      if (idea.kind === 'gratis') {
        // «Gratis esta semana» con zoom y círculo en «Gratis».
        if (await scrollTo(page, /Gratis esta semana/i, 120)) {
          await settle(page, 1500);
          const head = await visibleBox(page, /Gratis esta semana/i, 0, 400);
          const pill = await visibleBox(page, /^\s*Gratis\s*$/i, (head?.y ?? 100) + 20, 500);
          await zoomOn(page, pill, 2.2, 1800);
        }
        await page.waitForTimeout(3600);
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
        if (idea.priceText) await zoomOn(page, await visibleBox(page, rx(idea.priceText), 60, 420), 1.8, 1300);
        // Después, «Dónde comprarlo» (sin Instant Gaming: está oculto).
        if (await scrollTo(page, /Dónde comprarlo/i, 110)) await page.waitForTimeout(1400);
      }
      // Cierre con el logotipo.
      await page.evaluate(() => window.__clip.outro());
      await page.waitForTimeout(1900);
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
