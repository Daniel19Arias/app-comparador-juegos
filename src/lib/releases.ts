import { StoreError } from '../stores/errors';

export const STEAM_FEATURED_URL = 'https://store.steampowered.com/api/featuredcategories?cc=ES&l=spanish';
export const steamDetailsUrl = (id: string): string =>
  `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(id)}&filters=release_date&l=english`;

export interface ReleaseRow {
  store_id: 'steam';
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
