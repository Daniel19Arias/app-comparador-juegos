import type { StoreId } from '../stores/types';
import { STORE_NAMES } from '../theme/stores';
import { isHttpUrl, isStoreId } from './deals';

/** Juego gratis vigente ya validado (vista pública `current_free_games`). */
export interface FreeGame {
  key: string;
  title: string;
  store: StoreId;
  url: string;
  imageUrl?: string;
  /** Fin de la promoción en ms epoch; null si la tienda no da fecha. */
  endsAt: number | null;
}

const DAY_MS = 86_400_000;

function parseDate(v: unknown): number | null {
  if (typeof v !== 'string' || v.trim() === '') return null;
  const t = Date.parse(v);
  return Number.isFinite(t) ? t : null;
}

/** Valida una fila; null si no sirve o si la promoción ya terminó respecto a `now`. */
export function parseFreeGame(row: unknown, now: number): FreeGame | null {
  if (!row || typeof row !== 'object') return null;
  const r = row as Record<string, unknown>;
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  if (!title || !isStoreId(r.store) || !isHttpUrl(r.url)) return null;
  const endsAt = parseDate(r.ends_at);
  if (endsAt != null && endsAt <= now) return null;
  const startsAt = parseDate(r.starts_at);
  if (startsAt != null && startsAt > now) return null;
  return {
    key: `${r.store}|${title.toLowerCase()}`,
    title,
    store: r.store,
    url: r.url,
    imageUrl: isHttpUrl(r.image_url) ? r.image_url : undefined,
    endsAt,
  };
}

/** Valida la respuesta completa: descarta inválidas, vencidas y duplicados; [] si no es una lista. */
export function parseFreeGames(body: unknown, now: number, max = 8): FreeGame[] {
  if (!Array.isArray(body)) return [];
  const seen = new Set<string>();
  const out: FreeGame[] = [];
  for (const row of body) {
    const g = parseFreeGame(row, now);
    if (!g || seen.has(g.key)) continue;
    seen.add(g.key);
    out.push(g);
    if (out.length >= max) break;
  }
  return out;
}

const startOfDay = (t: number): number => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Días naturales (hora local) entre `now` y el fin. */
function calendarDaysLeft(endsAt: number, now: number): number {
  return Math.round((startOfDay(endsAt) - startOfDay(now)) / DAY_MS);
}

/** "Termina hoy" / "Termina mañana" / "Termina en 3 días"; null si no hay fecha o ya terminó. */
export function endsInText(endsAt: number | null, now: number): string | null {
  if (endsAt == null || endsAt <= now) return null;
  const days = calendarDaysLeft(endsAt, now);
  if (days <= 0) return 'Termina hoy';
  if (days === 1) return 'Termina mañana';
  return `Termina en ${days} días`;
}

/** Día de la semana en español ("jueves") para la lectura accesible; '' si no hay fecha o Intl no lo soporta. */
function weekdayName(endsAt: number): string {
  try {
    return new Date(endsAt).toLocaleDateString('es-ES', { weekday: 'long' });
  } catch {
    return '';
  }
}

/** "Gratis hasta el jueves en Epic Games. Abre la tienda" (sin fecha: "Gratis en Epic Games…"). */
export function spokenFreeGame(g: FreeGame, now: number): string {
  const store = STORE_NAMES[g.store];
  const days = g.endsAt != null && g.endsAt > now ? calendarDaysLeft(g.endsAt, now) : null;
  let until = '';
  if (days != null) {
    const wd = weekdayName(g.endsAt as number);
    until = days <= 0 ? ' hasta hoy' : days === 1 ? ' hasta mañana' : wd ? ` hasta el ${wd}` : '';
  }
  return `${g.title}. Gratis${until} en ${store}. Abre la tienda`;
}
