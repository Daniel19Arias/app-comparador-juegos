import { describe, expect, it } from 'vitest';
import { freeReminder, icsEvent } from '../calendar';

const NOW = Date.parse('2026-12-22T12:00:00Z');
const game = { key: 'juego uno', title: 'Juego, uno; el más largo de todos los juegos que se regalan', url: 'https://store.epicgames.com/p/uno', endsAt: Date.parse('2026-12-23T16:00:00Z') };

describe('recordatorio de juego gratis', () => {
  it('avisa tres horas antes de que acabe', () => {
    const e = freeReminder(game, 'Epic Games', NOW)!;
    const ics = icsEvent(e, NOW);
    expect(ics).toContain('DTSTART:20261223T130000Z');
    expect(ics.replace(/\r\n /g, '')).toContain('SUMMARY:Canjea Juego\\, uno\\; el más largo');
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });

  it('sin fecha de fin, o acabando ya, no hay recordatorio', () => {
    expect(freeReminder({ ...game, endsAt: null }, 'Epic Games', NOW)).toBeNull();
    expect(freeReminder({ ...game, endsAt: NOW + 60_000 }, 'Epic Games', NOW)).toBeNull();
  });

  it('un evento de día completo usa fechas sin hora', () => {
    const ics = icsEvent({ id: 'x', title: 'Rebajas', start: Date.parse('2027-03-18T00:00:00Z'), allDay: true }, NOW);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270318');
    expect(ics).toContain('DTEND;VALUE=DATE:20270319');
  });
});
