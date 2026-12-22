import { afterAll, describe, expect, it } from 'vitest';
import { madridClock, madridDate, madridDayDiff, madridParts } from '../tz';
import { endsAtText, updatedText } from '../../features/freshness';
import { endingSoonLabel } from '../../features/homeStats';
import { endsInText } from '../../features/freeGames';
import { freeShareParts } from '../../features/shareLinks';

const prevTz = process.env.TZ;
afterAll(() => { if (prevTz === undefined) delete process.env.TZ; else process.env.TZ = prevTz; });

// Instantes UTC fijos. 22-dic-2026 (invierno): Madrid = UTC+1. 15-jul-2026 (verano): Madrid = UTC+2.
const FIN_GRATIS = Date.UTC(2026, 11, 22, 16, 0); // Epic termina 16:00 UTC = 17:00 en Madrid
const AHORA = Date.UTC(2026, 11, 22, 12, 52); // 13:52 en Madrid
const NOCHE = Date.UTC(2026, 11, 22, 22, 30); // 23:30 en Madrid (22 dic)
const FIN_TRAS_MEDIANOCHE = Date.UTC(2026, 11, 22, 23, 30); // 00:30 del 23 dic en Madrid

// El resultado NO puede depender de la zona del proceso (Vercel va en UTC; un móvil, en cualquiera).
describe.each(['UTC', 'America/Los_Angeles', 'Pacific/Auckland', 'Europe/Madrid'])('con TZ del proceso = %s', (tz) => {
  it('hora peninsular correcta: fin del gratis 17:00 y sello 13:52 (no 16:00 ni 12:52)', () => {
    process.env.TZ = tz;
    expect(madridClock(FIN_GRATIS)).toBe('17:00');
    expect(endsAtText(FIN_GRATIS, AHORA)).toBe('Termina hoy a las 17:00');
    expect(madridClock(AHORA)).toBe('13:52');
    expect(updatedText(Date.UTC(2026, 11, 22, 12, 52), AHORA + 60_000, 'Precios revisados')).toBe('Precios revisados hoy a las 13:52');
  });

  it('verano: UTC+2', () => {
    process.env.TZ = tz;
    expect(madridClock(Date.UTC(2026, 6, 15, 15, 0))).toBe('17:00');
    expect(madridParts(Date.UTC(2026, 6, 15, 15, 0))).toMatchObject({ d: 15, h: 17 });
  });

  it('cerca de medianoche: lo que acaba a las 00:30 de Madrid es «mañana», no «hoy»', () => {
    process.env.TZ = tz;
    // En UTC sería el mismo día 22 (23:30Z); en Madrid ya es el 23.
    expect(madridDayDiff(FIN_TRAS_MEDIANOCHE, NOCHE)).toBe(1);
    expect(endsAtText(FIN_TRAS_MEDIANOCHE, NOCHE)).toBe('Termina mañana a las 00:30');
    expect(endsInText(FIN_TRAS_MEDIANOCHE, NOCHE)).toBe('Termina mañana');
    expect(endingSoonLabel(FIN_TRAS_MEDIANOCHE, NOCHE)).toBe('Termina mañana');
    // Y a las 23:30 de Madrid, algo que acaba a las 23:50 de Madrid sigue siendo «hoy».
    expect(endsAtText(Date.UTC(2026, 11, 22, 22, 50), NOCHE)).toBe('Termina hoy a las 23:50');
  });

  it('el texto de compartir lleva la hora peninsular', () => {
    process.env.TZ = tz;
    expect(freeShareParts('Demonic Mahjong', 'epic', FIN_GRATIS, AHORA, 'https://g.test').text).toContain('Termina hoy a las 17:00');
  });

  it('fechas sueltas en Madrid (una a las 23:30Z ya es del día siguiente)', () => {
    process.env.TZ = tz;
    expect(madridDate(FIN_TRAS_MEDIANOCHE, { day: 'numeric', month: 'short' }).replace('.', '')).toBe('23 dic');
  });
});
