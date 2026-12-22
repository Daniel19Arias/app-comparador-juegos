/** Recordatorios para el calendario del móvil u ordenador (formato iCalendar, sin cuentas ni servidor). */
export interface CalendarEvent {
  /** Identificador estable: añadirlo dos veces no duplica el evento. */
  id: string;
  title: string;
  /** ms epoch. Con `allDay`, el día (UTC) en que empieza. */
  start: number;
  allDay?: boolean;
  url?: string | null;
}

const escape = (s: string): string => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const stamp = (ms: number): string => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** El formato pide líneas de 75 bytes como mucho; las de continuación empiezan con un espacio. */
function fold(line: string): string {
  const out: string[] = [];
  let part = '';
  let size = 0;
  for (const ch of line) {
    const code = ch.codePointAt(0) as number;
    const bytes = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (size + bytes > 74) { out.push(part); part = ' '; size = 1; }
    part += ch;
    size += bytes;
  }
  out.push(part);
  return out.join('\r\n');
}

export function icsEvent(e: CalendarEvent, now: number): string {
  const day = (ms: number) => stamp(ms).slice(0, 8);
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gangazo//ES', 'BEGIN:VEVENT',
    `UID:${e.id}@gangazo`,
    `DTSTAMP:${stamp(now)}`,
    ...(e.allDay ? [`DTSTART;VALUE=DATE:${day(e.start)}`, `DTEND;VALUE=DATE:${day(e.start + 86_400_000)}`] : [`DTSTART:${stamp(e.start)}`, `DTEND:${stamp(e.start + 30 * 60_000)}`]),
    `SUMMARY:${escape(e.title)}`,
    ...(e.url ? [`URL:${e.url}`, `DESCRIPTION:${escape(e.url)}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}

/** Cuánto antes de que acabe un juego gratis se avisa. */
const BEFORE_END_MS = 3 * 3_600_000;

/** Aviso unas horas antes de que caduque un juego gratis. null si no sabemos cuándo acaba o queda menos de una hora. */
export function freeReminder(game: { key: string; title: string; url: string; endsAt?: number | null }, store: string, now: number): CalendarEvent | null {
  if (game.endsAt == null || game.endsAt - now < 3_600_000) return null;
  return {
    id: `gratis-${game.key.replace(/[^a-z0-9]+/g, '-')}-${game.endsAt}`,
    title: `Canjea ${game.title} gratis en ${store} antes de que acabe`,
    start: Math.max(now, game.endsAt - BEFORE_END_MS),
    url: game.url,
  };
}
