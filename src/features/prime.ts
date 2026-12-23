import type { StoreId } from '../stores/types';

/** Dónde se canjea el código del juego. */
export type PrimeRedeem = 'epic' | 'gog' | 'amazon';

export const PRIME_REDEEM_NAMES: Record<PrimeRedeem, string> = {
  epic: 'Epic Games',
  gog: 'GOG',
  amazon: 'Amazon Games',
};

export interface PrimeGame {
  key: string;
  title: string;
  redeemOn: PrimeRedeem;
  /** Primer día para canjearlo (ms epoch, inicio del día UTC). */
  from: number;
  /** Último día para canjearlo si se sabe. */
  until: number | null;
  /** Ya se puede canjear (false = llega más adelante). */
  available: boolean;
}

export interface PrimeList {
  claimUrl: string;
  games: PrimeGame[];
}

const DAY_MS = 86_400_000;
/** Sin fecha límite conocida, un juego se muestra hasta 35 días después de empezar. */
const DEFAULT_WINDOW_DAYS = 35;
/** Los que aún no han llegado se muestran si faltan como mucho 10 días. */
const UPCOMING_DAYS = 10;
const MAX_SHOWN = 8;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const day = (v: unknown): number | null => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(t) ? t : null;
};
const isRedeem = (v: unknown): v is PrimeRedeem => v === 'epic' || v === 'gog' || v === 'amazon';

/** Valida data/prime.json y devuelve lo que toca mostrar en `now`: primero lo ya canjeable (lo más nuevo antes), luego lo que llega. */
export function parsePrime(json: unknown, now: number): PrimeList {
  const claimUrl = isObj(json) && typeof json.claimUrl === 'string' && /^https:\/\//.test(json.claimUrl) ? json.claimUrl : 'https://luna.amazon.com/claims';
  const raw = isObj(json) && Array.isArray(json.games) ? json.games : [];
  const games: PrimeGame[] = [];
  for (const g of raw) {
    if (!isObj(g) || typeof g.title !== 'string' || !g.title.trim() || !isRedeem(g.redeemOn)) continue;
    const from = day(g.from);
    if (from == null) continue;
    const until = day(g.until);
    const end = until != null ? until + DAY_MS : from + DEFAULT_WINDOW_DAYS * DAY_MS;
    if (end <= now) continue;
    const available = from <= now;
    if (!available && from - now > UPCOMING_DAYS * DAY_MS) continue;
    games.push({ key: `${g.title}-${from}`, title: g.title.trim(), redeemOn: g.redeemOn, from, until, available });
  }
  games.sort((a, b) => (a.available === b.available ? (a.available ? b.from - a.from : a.from - b.from) : a.available ? -1 : 1));
  return { claimUrl, games: games.slice(0, MAX_SHOWN) };
}

const fmt = (ms: number) => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** «Disponible desde el 3 dic 2026» / «Llega el 10 dic 2026». */
export function primeWhen(g: PrimeGame): string {
  const until = g.until != null ? `, hasta el ${fmt(g.until)}` : '';
  return g.available ? `Disponible desde el ${fmt(g.from)}${until}` : `Llega el ${fmt(g.from)}`;
}

const fmtShort = (ms: number) => new Date(ms).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Versión corta para las filas del móvil, donde la larga se cortaba: «Desde el 3 dic» / «Hasta el 5 ene» / «Llega el 29 dic». */
export const primeWhenShort = (g: PrimeGame): string =>
  !g.available ? `Llega el ${fmtShort(g.from)}` : g.until != null ? `Hasta el ${fmtShort(g.until)}` : `Desde el ${fmtShort(g.from)}`;

export const redeemStoreId = (r: PrimeRedeem): StoreId | null => (r === 'epic' ? 'epic' : r === 'gog' ? 'gog' : null);
