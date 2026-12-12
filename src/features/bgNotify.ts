import type { AlertHit } from './alerts';
import { ruleText } from './alerts';
import type { FavHit, Launch } from './favAlerts';
import type { FreeGame } from './freeGames';
import { STORE_NAMES } from '../theme/stores';

/** Activado por el usuario en Ajustes (iPhone). */
export const BG_ENABLED_KEY = 'bgnotify.v1';
/** Avisos ya enviados (para no repetirlos en cada comprobación). */
export const NOTIFIED_KEY = 'notified.v1';
const MAX_SEEN = 120;
/** Tope por comprobación: no se llena la pantalla de bloqueo. */
export const MAX_PER_RUN = 3;

export interface Notice {
  id: string;
  title: string;
  body: string;
  /** Enlace que abre la notificación al tocarla. */
  url: string;
}

/** Menor precio ya avisado de un juego (a partir de los ids `a|clave|precio|tienda`); null si nunca se avisó. */
export function lowestNotified(seen: string[], key: string): number | null {
  const prefix = `a|${key}|`;
  let min: number | null = null;
  for (const id of seen) {
    if (!id.startsWith(prefix)) continue;
    const price = Number(id.slice(prefix.length).split('|')[0]);
    if (Number.isFinite(price) && (min == null || price < min)) min = price;
  }
  return min;
}

export function parseSeen(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(-MAX_SEEN) : [];
  } catch {
    return [];
  }
}

/**
 * Decide qué notificar: avisos de precio cumplidos y juegos gratis nuevos, sin repetir lo ya avisado.
 * Un aviso de precio vuelve a notificar solo si el precio es menor que el último avisado de ese juego. Devuelve también la lista de «vistos» actualizada.
 */
export function planNotices(
  { hits, free, seen, favHits = [], launches = [] }: {
    hits: AlertHit[]; free: FreeGame[]; seen: string[]; favHits?: FavHit[]; launches?: Launch[];
  },
  money: (n: number, currency: string) => string,
): { notices: Notice[]; seen: string[] } {
  const known = new Set(seen);
  const notices: Notice[] = [];
  for (const h of hits) {
    const id = `a|${h.alert.key}|${h.price}|${h.store}`;
    if (known.has(id)) continue;
    // Solo se vuelve a avisar si el precio es menor que el último ya avisado de ese juego (no por subidas ni cambios de tienda a más caro).
    const lastMin = lowestNotified(seen, h.alert.key);
    if (lastMin != null && h.price >= lastMin) continue;
    notices.push({
      id,
      title: `${h.alert.title} cumple tu aviso`,
      body: `${money(h.price, h.alert.currency)} en ${h.store} (${ruleText(h.alert, money)})`,
      url: h.url,
    });
  }
  for (const h of favHits) {
    if (known.has(h.id)) continue;
    const extra = h.kind === 'low' ? 'mínimo histórico' : `-${h.discountPct} %`;
    notices.push({
      id: h.id,
      title: h.kind === 'low' ? `${h.title} está en su mínimo histórico` : `${h.title} baja un ${h.discountPct} %`,
      body: `${money(h.price, h.currency)} en ${h.store} (${extra})`,
      url: h.url,
    });
  }
  for (const l of launches) {
    if (known.has(l.id)) continue;
    notices.push({ id: l.id, title: `${l.title} ya está a la venta`, body: 'Uno de tus favoritos acaba de salir.', url: l.url });
  }
  for (const g of free) {
    const id = `f|${g.key}`;
    if (known.has(id)) continue;
    notices.push({ id, title: `Gratis: ${g.title}`, body: `Reclámalo ahora en ${STORE_NAMES[g.store]}`, url: g.url });
  }
  const sent = notices.slice(0, MAX_PER_RUN);
  // Solo se marcan como vistos los que se envían: el resto saldrá en la siguiente comprobación.
  return { notices: sent, seen: [...seen, ...sent.map((n) => n.id)].slice(-MAX_SEEN) };
}
