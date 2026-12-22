/**
 * Zona horaria de TODO lo que ve el usuario: la hora peninsular. Se fija explícitamente (no depende de dónde corra el
 * código: el prerenderizado de Vercel va en UTC y un móvil puede tener otra zona).
 */
export const TZ = 'Europe/Madrid';

interface Parts { y: number; m: number; d: number; h: number; min: number }

const fmt = (() => {
  try { return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }); } catch { return null; }
})();

/** Año, mes, día, hora y minuto en Europe/Madrid. Si Intl no soporta zonas, cae a la hora local del dispositivo. */
export function madridParts(t: number): Parts {
  if (fmt) {
    const o: Record<string, number> = {};
    for (const p of fmt.formatToParts(new Date(t))) if (p.type !== 'literal') o[p.type] = Number(p.value);
    return { y: o.year, m: o.month, d: o.day, h: o.hour % 24, min: o.minute };
  }
  const d = new Date(t);
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), h: d.getHours(), min: d.getMinutes() };
}

/** Número de día natural en Madrid (para restar días sin errores de horario de verano). */
export function madridDayNumber(t: number): number {
  const p = madridParts(t);
  return Math.floor(Date.UTC(p.y, p.m - 1, p.d) / 86_400_000);
}

/** Días naturales en Madrid entre `now` y `t`: 0 hoy, 1 mañana, -1 ayer. */
export function madridDayDiff(t: number, now: number): number {
  return madridDayNumber(t) - madridDayNumber(now);
}

/** «17:00» en hora de Madrid. */
export function madridClock(t: number): string {
  const p = madridParts(t);
  return `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
}

/** toLocaleDateString en es-ES forzado a Madrid. */
export function madridDate(t: number, opts: Intl.DateTimeFormatOptions): string {
  try { return new Date(t).toLocaleDateString('es-ES', { ...opts, timeZone: TZ }); } catch { return ''; }
}

/** toLocaleString (fecha y hora) en es-ES forzado a Madrid. */
export function madridDateTime(t: number, opts?: Intl.DateTimeFormatOptions): string {
  try { return new Date(t).toLocaleString('es-ES', { ...(opts ?? {}), timeZone: TZ }); } catch { return ''; }
}
