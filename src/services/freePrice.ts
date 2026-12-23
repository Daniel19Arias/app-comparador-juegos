import { regularFromOffers, type RegularPrice } from '../features/freePrice';
import type { FreeGame } from '../features/freeGames';
import { getRawStorage } from '../features/storage';
import { epic } from '../stores/epic';

const KEY = 'freeprice.v1';
const TIMEOUT_MS = 8000;
const MAX_SAVED = 6;
const asked = new Map<string, Promise<RegularPrice | null>>();

const valid = (v: unknown): v is RegularPrice => {
  const p = v as RegularPrice | null;
  return !!p && typeof p.regularPrice === 'number' && p.regularPrice > 0 && typeof p.currency === 'string' && /^[A-Z]{3}$/.test(p.currency);
};

/** Lo ya averiguado en este dispositivo: en cada visita no se vuelve a preguntar a Epic por el mismo regalo. */
async function readSaved(): Promise<Record<string, unknown>> {
  try {
    const saved: unknown = JSON.parse((await getRawStorage().getItem(KEY)) ?? 'null');
    return saved && typeof saved === 'object' ? (saved as Record<string, unknown>) : {};
  } catch { return {}; }
}

async function save(id: string, price: RegularPrice): Promise<void> {
  try {
    const recent = Object.entries(await readSaved()).filter(([k]) => k !== id).slice(-(MAX_SAVED - 1));
    await getRawStorage().setItem(KEY, JSON.stringify(Object.fromEntries([...recent, [id, price]])));
  } catch { /* sin almacenamiento: se volverá a preguntar */ }
}

async function lookUp(g: FreeGame, country: string, id: string): Promise<RegularPrice | null> {
  const known = (await readSaved())[id];
  if (valid(known)) return known;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const price = regularFromOffers(g.title, await epic.search(g.title, country, ctrl.signal));
    if (price) await save(id, price);
    return price;
  } catch {
    asked.delete(id); // un fallo no se recuerda
    return null;
  } finally { clearTimeout(timer); }
}

/** Precio habitual que da la tienda de Epic para un juego que regala; null si no lo da o no responde. Nunca lanza. */
export function fetchRegularPrice(g: FreeGame, country: string): Promise<RegularPrice | null> {
  const id = `${g.key}|${g.endsAt ?? ''}|${country}`;
  let p = asked.get(id);
  if (!p) asked.set(id, (p = lookUp(g, country, id)));
  return p;
}
