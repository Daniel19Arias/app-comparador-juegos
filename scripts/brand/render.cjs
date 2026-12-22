// Regenera los recursos de marca de la web a partir del dibujo maestro, public/icon.svg: favicon.ico, icon-192.png,
// icon-512.png, icon-maskable-512.png, apple-touch-icon.png, badge-96.png (avisos en Android) y og.png (al compartir).
// Requiere Playwright con Chromium (o PW_CHROMIUM_PATH). Uso: node scripts/brand/render.cjs
// Si cambia el dibujo, sube el «?v=» de los iconos en public/manifest.webmanifest y el de og.png en app/+html.tsx:
// Chrome y las apps de mensajería no vuelven a bajar una imagen si su dirección es la misma.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const PUBLIC = path.join(__dirname, '../../public');

/** Se ejecuta DENTRO de la página, con el SVG maestro abierto: lo adapta a cada uso. */
const paint = async function paint(kind) {
  const svg = document.documentElement;
  const bg = document.getElementById('fondo');
  const tag = document.getElementById('etiqueta');
  if (kind === 'tab') return;

  if (kind === 'badge') {
    // Android solo mira la transparencia: silueta blanca con el mando y el «%» recortados.
    const tones = { '#FFD60A': '#fff', '#FF3B30': '#fff', '#0C0F2D': '#000', '#FFF': '#000' };
    for (const el of tag.querySelectorAll('*')) {
      for (const a of ['fill', 'stroke']) if (tones[el.getAttribute(a)]) el.setAttribute(a, tones[el.getAttribute(a)]);
    }
    const mask = document.createElementNS(svg.namespaceURI, 'mask');
    mask.id = 'silueta';
    mask.append(tag);
    svg.append(mask);
    bg.removeAttribute('rx');
    bg.setAttribute('fill', '#fff');
    bg.setAttribute('mask', 'url(#silueta)');
    return;
  }

  tag.style.filter = 'drop-shadow(0 14px 18px rgba(8,8,32,.5))'; // la misma sombra que el icono de la app
  if (kind !== 'icon') bg.removeAttribute('rx'); // fondo a sangre: las esquinas las recorta el sistema
  // Zona segura de los iconos adaptables: un círculo del 80 % del lado.
  if (kind === 'maskable') tag.setAttribute('transform', 'translate(512 512) scale(.88) translate(-513 -516)');

  if (kind === 'og') {
    // Logotipo, nombre y lema caben en el cuadrado central (630 px): es lo que queda cuando una app recorta la miniatura.
    const shape = tag.querySelector('path').getAttribute('d');
    svg.setAttribute('viewBox', '0 0 1200 630');
    tag.setAttribute('transform', 'translate(600 148) scale(.291) translate(-513 -516)');
    bg.insertAdjacentHTML('afterend', `
      <style>
        @font-face{font-family:Archivo;font-weight:600;src:url(fonts/archivo-600.woff2)}
        @font-face{font-family:Archivo;font-weight:800;src:url(fonts/archivo-800.woff2)}
      </style>
      <rect width="1200" height="630" fill="#1B1950"/>
      <g fill="#23216A">
        <path transform="translate(-172 575) scale(.9) translate(-512 -570)" d="${shape}"/>
        <path transform="translate(1290 60) scale(.9) translate(-512 -570)" d="${shape}"/>
      </g>
      <circle cx="1044" cy="129" r="28" fill="#1B1950"/>
      <g font-family="Archivo" font-weight="600" text-anchor="middle" fill="#FFF">
        <text x="600" y="376" font-size="137" font-weight="800">Gangazo</text>
        <g font-size="56" letter-spacing="-.7"><text x="600" y="465">Compara precios</text><text x="600" y="525">de videojuegos</text></g>
        <text x="600" y="588" font-size="31" fill="#BDBAF2">Steam · Epic Games · GOG · Xbox · PlayStation · Nintendo</text>
      </g>`);
    bg.remove();
    const fonts = await Promise.all([600, 800].map((w) => document.fonts.load(`${w} 40px Archivo`)));
    if (fonts.some((f) => f.length === 0)) throw new Error('No se ha cargado la tipografía Archivo (public/fonts)');
  }
};

/** Archivo .ico con un PNG por tamaño. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map((x) => x.png)]);
}

(async () => {
  const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

  /** Captura por CDP y no con page.screenshot(), que prima la velocidad: mismos píxeles con la mitad de peso. */
  const render = async (kind, width, height = width, scale = 1) => {
    await page.setViewportSize({ width, height });
    await page.goto('file://' + path.join(PUBLIC, 'icon.svg'));
    await page.evaluate(paint, kind);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale } });
    return Buffer.from(data, 'base64');
  };
  const save = (name, data) => {
    fs.writeFileSync(path.join(PUBLIC, name), data);
    console.log('public/%s: %d KB', name, Math.ceil(data.length / 1024));
  };

  const tabs = [];
  for (const size of [16, 32, 48]) tabs.push({ size, png: await render('tab', size) });
  save('favicon.ico', ico(tabs));
  save('icon-192.png', await render('icon', 192));
  save('icon-512.png', await render('icon', 512));
  save('icon-maskable-512.png', await render('maskable', 512));
  save('apple-touch-icon.png', await render('square', 180));
  save('badge-96.png', await render('badge', 32, 32, 3)); // 32 puntos: usa el dibujo simplificado, como se verá en la barra
  save('og.png', await render('og', 1200, 630));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
