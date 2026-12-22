/** Textos de fecha y hora REALES (fin de promoción, última revisión de precios). Nunca inventan: sin dato, devuelven null. */

import { madridClock, madridDate, madridDayDiff } from '../lib/tz';

/** Días naturales (hora de Madrid) entre `now` y `t`: 0 hoy, 1 mañana, -1 ayer. */
export const dayDiff = madridDayDiff;

/** Hora en formato 24 h de Madrid: «17:00». */
export const clock = madridClock;

const safeDate = madridDate;

/** «24 dic» (sin punto final de la abreviatura). */
export function shortDate(t: number): string {
  return safeDate(t, { day: 'numeric', month: 'short' }).replace(/\./g, '');
}

/**
 * Fin de una promoción con su hora: «Termina hoy a las 17:00», «Termina mañana a las 17:00»,
 * «Termina el jueves a las 17:00» (hasta 6 días) o «Termina el 24 dic a las 17:00». null si no hay fecha o ya pasó.
 */
export function endsAtText(endsAt: number | null | undefined, now: number): string | null {
  if (endsAt == null || !Number.isFinite(endsAt) || endsAt <= now) return null;
  const days = dayDiff(endsAt, now);
  const at = `a las ${clock(endsAt)}`;
  if (days <= 0) return `Termina hoy ${at}`;
  if (days === 1) return `Termina mañana ${at}`;
  if (days <= 6) {
    const wd = safeDate(endsAt, { weekday: 'long' });
    if (wd) return `Termina el ${wd} ${at}`;
  }
  return `Termina el ${shortDate(endsAt)} ${at}`;
}

/** Fecha corta del fin («22 dic»), para títulos. null sin dato. */
export function endsDateShort(endsAt: number | null | undefined, now: number): string | null {
  if (endsAt == null || !Number.isFinite(endsAt) || endsAt <= now) return null;
  return shortDate(endsAt);
}

/**
 * Sello de frescura de un dato con marca de tiempo REAL: «Precios revisados hoy a las 11:39», «… ayer a las 23:10»,
 * «… el 20 dic». null si no hay marca o está en el futuro (reloj raro): no se muestra nada.
 */
export function updatedText(ts: number | null | undefined, now: number, prefix = 'Actualizado'): string | null {
  if (ts == null || !Number.isFinite(ts) || ts > now + 5 * 60_000) return null;
  const days = dayDiff(ts, now);
  if (days === 0) return `${prefix} hoy a las ${clock(ts)}`;
  if (days === -1) return `${prefix} ayer a las ${clock(ts)}`;
  return `${prefix} el ${shortDate(ts)}`;
}
