import { StoreError } from '../stores/errors';

export const STEAM_FEATURED_URL = 'https://store.steampowered.com/api/featuredcategories?cc=ES&l=spanish';
export const steamDetailsUrl = (id: string): string =>
  `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(id)}&filters=release_date&l=english`;

export interface ReleaseRow {
  store_id: 'steam' | 'gog';
  store_game_id: string;
  title: string;
  image_url: string | null;
  url: string;
  kind: 'new' | 'upcoming';
  release_date: string | null; // YYYY-MM-DD
  price: number | null;
  currency: string | null;
  discount_pct: number | null;
  last_seen_at: string;
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// Contenido que no es un juego por sí mismo: demos, DLC, packs, bandas sonoras...
const NOISE_RE =
  /\b(demo|playtest|beta|soundtrack|ost|artbook|dlc|season pass|expansion pass|upgrade|bonus content)\b|\b(character|costume|skin|starter|supporter|booster|cosmetic|item|weapon) (pack|set|bundle)\b|\b(tamer|hero|outfit) set\b/i;

/** Heurística: ¿el título parece contenido adicional (demo, DLC, pack) y no un juego? */
export const isReleaseNoise = (title: string): boolean => NOISE_RE.test(title);

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

/**
 * Fecha de lanzamiento de Steam en inglés ("Nov 25, 2026" o "25 Nov, 2026") -> "2026-11-25".
 * Solo fechas completas: "Q1 2027", "2027", "Coming soon" o "To be announced" devuelven null.
 */
export function parseSteamReleaseDate(text: unknown): string | null {
  const s = str(text);
  if (!s) return null;
  const a = /^([A-Za-z]{3,9})\.? (\d{1,2}),? (\d{4})$/.exec(s);
  const b = /^(\d{1,2}) ([A-Za-z]{3,9})\.?,? (\d{4})$/.exec(s);
  const [mon, day, year] = a ? [a[1], a[2], a[3]] : b ? [b[2], b[1], b[3]] : [null, null, null];
  const month = mon ? MONTHS[mon.slice(0, 3).toLowerCase()] : undefined;
  const d = Number(day);
  if (!month || !(d >= 1 && d <= 31) || !year) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** Fecha de un appdetails: { "<id>": { success, data: { release_date: { coming_soon, date } } } }. null si no hay fecha completa. */
export function parseSteamDetailsDate(json: unknown, id: string): string | null {
  const entry = isObj(json) ? json[id] : undefined;
  const data = isObj(entry) && entry.success === true && isObj(entry.data) ? entry.data : undefined;
  const rd = isObj(data?.release_date) ? (data?.release_date as Obj) : undefined;
  return parseSteamReleaseDate(rd?.date);
}

function rowsOf(list: unknown, kind: ReleaseRow['kind'], now: string): ReleaseRow[] {
  const items = isObj(list) && Array.isArray(list.items) ? list.items : [];
  const out: ReleaseRow[] = [];
  for (const it of items) {
    if (!isObj(it)) continue;
    const id = typeof it.id === 'number' || typeof it.id === 'string' ? String(it.id) : null;
    const title = str(it.name);
    if (!id || !title) continue;
    const final = num(it.final_price);
    out.push({
      store_id: 'steam',
      store_game_id: id,
      title,
      image_url: str(it.header_image) ?? str(it.large_capsule_image),
      url: `https://store.steampowered.com/app/${id}`,
      kind,
      release_date: null,
      price: final != null && final > 0 ? final / 100 : null,
      currency: final != null && final > 0 ? str(it.currency) : null,
      discount_pct: num(it.discount_percent),
      last_seen_at: now,
    });
  }
  return out;
}

/**
 * Nuevos lanzamientos y próximos de la API pública `featuredcategories` de Steam.
 * Lanza StoreError('parse') si no hay ni `new_releases` ni `coming_soon`.
 * AVISO: la forma se escribió de memoria y NO está verificada contra la red real (se comprueba con --dry-run en Actions).
 */
export function parseSteamFeatured(json: unknown, now: Date = new Date()): ReleaseRow[] {
  if (!isObj(json) || (!isObj(json.new_releases) && !isObj(json.coming_soon))) {
    throw new StoreError('parse', 'steam', 'steam: falta new_releases/coming_soon en featuredcategories');
  }
  const t = now.toISOString();
  return [...rowsOf(json.new_releases, 'new', t), ...rowsOf(json.coming_soon, 'upcoming', t)];
}

// --- GOG -----------------------------------------------------------------------------------------------------------
// Catálogo público de GOG ordenado por fecha de lanzamiento (primero lo más lejano). Formato VERIFICADO con la red real
// (nov 2026): products[{ id, title, releaseDate "AAAA.MM.DD", storeReleaseDate "AAAA.MM.DD"|null, storeLink, coverHorizontal,
// price: { finalMoney: { amount: "29.99", currency: "EUR" }, discount: "-10%"|null } | null }].
export const GOG_RELEASES_URL =
  'https://catalog.gog.com/v1/catalog?limit=60&order=desc:releaseDate&productType=in:game&countryCode=ES&locale=es-ES&currencyCode=EUR';

const GOG_NEW_DAYS = 30; // «recién salido»: hasta 30 días atrás
const GOG_UPCOMING_DAYS = 90; // «próximo»: hasta 90 días por delante
const GOG_MAX_NEW = 12;
const GOG_MAX_UPCOMING = 15;
const DAY_MS = 86_400_000;

/** "2026.11.19" -> "2026-11-19"; null si no es una fecha completa válida. */
function gogDate(v: unknown): string | null {
  const m = typeof v === 'string' ? /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(v) : null;
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  return Number.isFinite(Date.parse(`${iso}T00:00:00Z`)) ? iso : null;
}
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/**
 * Nuevos y próximos del catálogo de GOG. La fecha efectiva es `storeReleaseDate` (cuándo llegó a la tienda) y, si no hay,
 * `releaseDate`: GOG reedita juegos antiguos con un `releaseDate` reciente, y esos no son novedad.
 * Lanza StoreError('parse') si no hay `products`.
 */
export function parseGogCatalog(json: unknown, now: Date = new Date()): ReleaseRow[] {
  const products = isObj(json) && Array.isArray(json.products) ? json.products : null;
  if (!products) throw new StoreError('parse', 'gog', 'gog: falta products en el catálogo');
  const today = now.toISOString().slice(0, 10);
  const seen = now.toISOString();
  const news: ReleaseRow[] = [];
  const upcoming: ReleaseRow[] = [];
  for (const p of products) {
    if (!isObj(p)) continue;
    const id = typeof p.id === 'string' || typeof p.id === 'number' ? String(p.id) : null;
    const title = str(p.title);
    const url = str(p.storeLink);
    const date = gogDate(p.storeReleaseDate) ?? gogDate(p.releaseDate);
    if (!id || !title || !url || !/^https?:\/\//.test(url) || !date) continue;
    const away = daysBetween(today, date); // >0 futuro, <=0 ya salió
    const kind: ReleaseRow['kind'] | null = away > 0 ? (away <= GOG_UPCOMING_DAYS ? 'upcoming' : null) : -away <= GOG_NEW_DAYS ? 'new' : null;
    if (!kind) continue;
    const money = isObj(p.price) && isObj(p.price.finalMoney) ? p.price.finalMoney : null;
    const amount = money ? Number(money.amount) : NaN;
    const currency = money ? str(money.currency) : null;
    const disc = isObj(p.price) && typeof p.price.discount === 'string' ? /(\d{1,3})\s*%/.exec(p.price.discount) : null;
    const row: ReleaseRow = {
      store_id: 'gog',
      store_game_id: id,
      title,
      image_url: str(p.coverHorizontal),
      url,
      kind,
      release_date: date,
      price: Number.isFinite(amount) && amount > 0 && currency ? amount : null,
      currency: Number.isFinite(amount) && amount > 0 ? currency : null,
      discount_pct: disc ? Number(disc[1]) : null,
      last_seen_at: seen,
    };
    (kind === 'new' ? news : upcoming).push(row);
  }
  // El catálogo viene del más lejano al más reciente: los próximos se quedan con los más cercanos.
  upcoming.sort((a, b) => (a.release_date ?? '').localeCompare(b.release_date ?? ''));
  news.sort((a, b) => (b.release_date ?? '').localeCompare(a.release_date ?? ''));
  return [...news.slice(0, GOG_MAX_NEW), ...upcoming.slice(0, GOG_MAX_UPCOMING)];
}
