import { expect, test } from '@playwright/test';
import { FREE_GAME, hasNoHorizontalOverflow, mockBackend } from './helpers';

test.describe('inicio', () => {
  test('muestra el buscador, juegos gratis y el acceso a Novedades', async ({ page }) => {
    await mockBackend(page, { free: [FREE_GAME] });
    await page.goto('/');
    await expect(page.getByLabel('Buscar juego')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Gratis esta semana' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Mark of the Deep/ })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Secciones de Gangazo' }).getByRole('link', { name: 'Novedades' })).toBeVisible();
  });

  test('ajustes: agrupa país, avisos, versión y aviso legal', async ({ page }) => {
    await mockBackend(page, {});
    await page.goto('/ajustes');
    await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
    await expect(page.getByRole('button', { name: /País:/ })).toBeVisible();
    await page.getByRole('link', { name: 'Aviso legal y privacidad' }).click();
    await expect(page).toHaveURL(/\/legal$/);
  });

  // Regresión (estilo iPhone, `?ios=1`): las secciones del inicio van en un envoltorio animado que debe ocupar todo
  // el ancho; si se ajusta al contenido, el texto de Prime se sale por la derecha y las filas de novedades se pegan.
  test('iPhone: las secciones del inicio ocupan el ancho y no se pegan', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mockBackend(page, {});
    await page.goto('/?ios=1');
    const prime = page.getByText(/Hace falta Amazon Prime activo para canjearlos/);
    await expect(prime).toBeVisible({ timeout: 15000 });
    const box = await prime.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(390);
    // Las filas de «Novedades» no se pegan: cada una mide más de 54 px (miniatura) y se separan entre sí.
    const first = await page.getByText('Fable', { exact: true }).last().boundingBox();
    const second = await page.getByText('Grand Theft Auto VI', { exact: true }).last().boundingBox();
    expect(second!.y - first!.y).toBeGreaterThan(54);
  });

  // Regresión: la cabecera se desbordaba por la derecha en móvil al añadir el botón Novedades, y entre
  // 640 y ~800 px el buscador se quedaba casi sin ancho. Se prueba también con una fuente más ancha, que
  // es la que hay en la CI cuando Google Fonts no carga (y en equipos sin las fuentes de la web).
  const WIDTHS = [320, 390, 639, 640, 700, 760, 799, 800, 820, 900, 959, 960, 1100];
  // Mínimo para poder escribir en la cabecera, también con fuentes de reserva anchas.
  const MIN_SEARCH_WIDTH = 110;
  for (const font of ['por defecto', 'DejaVu Sans']) {
    for (const width of WIDTHS) {
      test(`cabecera usable a ${width} px (${font})`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await mockBackend(page, { free: [FREE_GAME] });
        await page.goto('/');
        await expect(page.getByLabel('Buscar juego')).toBeAttached();
        if (font !== 'por defecto') await page.addStyleTag({ content: `*{font-family:'${font}',sans-serif !important}` });
        expect(await hasNoHorizontalOverflow(page)).toBe(true);
        const box = await page.getByLabel('Buscar juego').boundingBox();
        expect(box?.width ?? 0).toBeGreaterThanOrEqual(MIN_SEARCH_WIDTH);
        // Siempre hay un acceso a Novedades, en la cabecera o sobre el contenido.
        await expect(page.getByRole('navigation', { name: 'Secciones de Gangazo' }).getByRole('link', { name: 'Novedades' })).toBeVisible();
      });
    }
  }
});

test('los resultados salen según responde cada tienda, sin esperar a la más lenta', async ({ page }) => {
  await mockBackend(page);
  // GOG tarda 4 s; Steam responde al momento (este registro es el primero en consultarse).
  await page.route('**/functions/v1/store-proxy*', async (r) => {
    const target = decodeURIComponent(new URL(r.request().url()).searchParams.get('url') ?? '');
    if (r.request().method() !== 'OPTIONS' && target.includes('catalog.gog.com')) await new Promise((res) => setTimeout(res, 4000));
    await r.fallback();
  });
  await page.goto('/');
  await page.getByLabel('Buscar juego').fill('hades');
  await expect(page.getByText('Hades').first()).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Buscando en más tiendas…')).toBeVisible();
  await expect(page.getByText('Buscando en más tiendas…')).toBeHidden({ timeout: 8000 });
});

test('«Con Amazon Prime» muestra lo canjeable con su tienda y lo que llega', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); // en móvil salen todos en una fila con scroll
  await page.clock.setFixedTime(new Date('2026-12-12T12:00:00Z'));
  await mockBackend(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Con Amazon Prime' })).toBeVisible();
  await expect(page.getByRole('link', { name: /ABRISS: Build to Destroy\. Disponible desde el 10 dic 2026, hasta el 13 ene 2027\. Se canjea en Epic Games con Amazon Prime/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /The Coma 2B: Catacomb\. Llega el 17 dic/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Unrailed!\. Llega el 22 dic/ })).toBeVisible();
  await expect(page.getByText('Construction Simulator 3')).toHaveCount(0); // faltan 17 días: aún no
});

test('el orden elegido se recuerda al volver a abrir y se avisa si no hay conexión', async ({ page, context }) => {
  await mockBackend(page);
  await page.goto('/');
  await page.getByLabel('Buscar juego').fill('hades');
  await expect(page.getByText('Hades').first()).toBeVisible();
  await page.getByRole('radio', { name: 'Precio más bajo' }).click();
  await page.reload();
  expect(await page.evaluate(() => localStorage.getItem('listprefs.v1'))).toContain('"sort":"price"');

  await context.setOffline(true);
  await expect(page.getByRole('alert').filter({ hasText: 'Sin conexión' })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText('Sin conexión.')).toHaveCount(0);
});

test('el inicio tiene carrusel de ofertas, filtra por tienda y despliega más', async ({ page }) => {
  const deal = (i: number, store: string, pct: number) => ({
    game_title: `Juego ${i}`, store, url: `https://store.steampowered.com/app/${i}`, image_url: null, price: '9.99', regular_price: '19.99', currency: 'EUR', discount_pct: pct, country: 'ES',
  });
  // 14 ofertas: 5 van al carrusel y 9 a la rejilla (8 + «Ver 1 más»)
  const deals = [deal(1, 'steam', 90), ...Array.from({ length: 13 }, (_, i) => deal(i + 2, i % 2 ? 'gog' : 'steam', 80 - i))];
  await mockBackend(page, { deals });
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Mejor oferta: Juego 1/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Oferta siguiente' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /Oferta 1 de 5/ })).toBeChecked();
  await page.getByRole('button', { name: 'Oferta siguiente' }).click();
  await expect(page.getByRole('radio', { name: /Oferta 2 de 5/ })).toBeChecked();
  await page.getByRole('radio', { name: /Oferta 1 de 5/ }).click();
  await expect(page.getByRole('radio', { name: /Oferta 1 de 5/ })).toBeChecked();
  await expect(page.getByRole('button', { name: /Ver 1 ofertas más/ })).toBeVisible();
  await page.getByRole('button', { name: 'Ofertas de GOG' }).click();
  await expect(page.getByRole('link', { name: /^Juego \d+\. .*GOG/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Ofertas de Todas' }).click();
  await page.getByRole('button', { name: /Ver 1 ofertas más/ }).click();
  await expect(page.getByRole('button', { name: /ofertas más/ })).toHaveCount(0);
});

test('el inicio muestra filas deslizables de recién salidos y próximos', async ({ page }) => {
  const row = (o: Record<string, unknown>) => ({
    title: 'Juego', store: 'steam', url: 'https://store.steampowered.com/app/1', image_url: null, kind: 'new',
    release_date: null, price: null, currency: null, discount_pct: null, ...o,
  });
  await mockBackend(page, {
    releases: [
      row({ title: 'Juego Nuevo', url: 'https://store.steampowered.com/app/2' }),
      row({ title: 'Juego Futuro', kind: 'upcoming', release_date: '2099-12-10', url: 'https://store.steampowered.com/app/3' }),
    ],
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Recién salidos' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Juego Nuevo\. Abre la página/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Próximos lanzamientos' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Sale el 10 dic 2099\. Juego Futuro/ })).toBeVisible();
});

test('el aviso legal se abre desde el pie del inicio y una ruta inexistente muestra la página 404', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'Aviso legal y privacidad' }).click();
  await expect(page).toHaveURL(/\/legal$/);
  await expect(page.getByRole('heading', { name: 'Aviso legal y privacidad' })).toBeVisible();
  await expect(page.getByText(/No hay publicidad ni cookies de seguimiento/)).toBeVisible();
  await expect(page.getByRole("link", { name: /Contacto: danielsetita29@gmail.com/ })).toBeVisible();
  await page.goto('/esto/no/existe');
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible();
  await page.getByRole('link', { name: 'Ir al inicio' }).click();
  await expect(page.getByLabel('Buscar juego')).toBeVisible();
});

test('el buscador sugiere juegos al escribir y lanza la búsqueda al pulsar una sugerencia', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  const box = page.getByLabel('Buscar juego');
  await box.click();
  await box.pressSequentially('hád');
  await expect(page.getByRole('button', { name: 'Sugerencia: Hades II' })).toBeVisible();
  await page.getByRole('button', { name: 'Sugerencia: Hades II' }).click();
  await expect(box).toHaveValue('Hades II');
  await expect(page.getByRole('button', { name: /Sugerencia/ })).toHaveCount(0);
});

test('la tecla «/» enfoca el buscador', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  await page.getByRole('heading', { name: '¿Qué juego buscas?' }).waitFor();
  await page.keyboard.press('/');
  await expect(page.getByLabel('Buscar juego')).toBeFocused();
  await page.keyboard.type('hades');
  await expect(page.getByLabel('Buscar juego')).toHaveValue('hades');
});

test('la portada confirma la marca, dice qué hace y enlaza a instalar la app', async ({ page }) => {
  await mockBackend(page);
  await page.goto('/');
  await expect(page.getByText('Gangazo', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/Compara su precio en Steam, Epic, GOG, Xbox, PlayStation y Nintendo/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Instalar la app para Android y iPhone' })).toBeVisible();
  expect(await hasNoHorizontalOverflow(page)).toBe(true);
});
