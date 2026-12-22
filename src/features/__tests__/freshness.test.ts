import { describe, expect, it } from 'vitest';
import { madrid } from './_madrid';
import { clock, dayDiff, endsAtText, endsDateShort, updatedText } from '../freshness';

// Fechas en hora LOCAL (los textos usan la hora del dispositivo): así el test no depende de la zona horaria.
const at = (y: number, m: number, d: number, h = 0, min = 0) => madrid(y, m - 1, d, h, min);
const NOW = at(2026, 12, 22, 9, 30);

describe('endsAtText', () => {
  it('hoy, mañana, día de la semana y fecha, siempre con la hora real', () => {
    expect(endsAtText(at(2026, 12, 22, 17, 0), NOW)).toBe('Termina hoy a las 17:00');
    expect(endsAtText(at(2026, 12, 23, 17, 5), NOW)).toBe('Termina mañana a las 17:05');
    expect(endsAtText(at(2026, 12, 25, 17, 0), NOW)).toMatch(/^Termina el \S+ a las 17:00$/); // viernes
    expect(endsAtText(at(2027, 1, 4, 18, 0), NOW)).toBe('Termina el 4 ene a las 18:00');
  });
  it('sin fecha, ya terminada o no numérica: null (no se inventa nada)', () => {
    expect(endsAtText(null, NOW)).toBeNull();
    expect(endsAtText(undefined, NOW)).toBeNull();
    expect(endsAtText(at(2026, 12, 22, 9, 0), NOW)).toBeNull();
    expect(endsAtText(Number.NaN, NOW)).toBeNull();
  });
  it('endsDateShort', () => {
    expect(endsDateShort(at(2026, 12, 22, 17), NOW)).toBe('22 dic');
    expect(endsDateShort(null, NOW)).toBeNull();
  });
});

describe('updatedText', () => {
  it('hoy, ayer y fecha, con el prefijo pedido', () => {
    expect(updatedText(at(2026, 12, 22, 7, 5), NOW)).toBe('Actualizado hoy a las 07:05');
    expect(updatedText(at(2026, 12, 21, 23, 10), NOW, 'Precios revisados')).toBe('Precios revisados ayer a las 23:10');
    expect(updatedText(at(2026, 12, 18, 4, 0), NOW)).toBe('Actualizado el 18 dic');
  });
  it('sin marca o con marca en el futuro lejano: null', () => {
    expect(updatedText(null, NOW)).toBeNull();
    expect(updatedText(at(2026, 12, 23, 9, 0), NOW)).toBeNull();
    expect(updatedText(NOW + 60_000, NOW)).not.toBeNull(); // pequeña deriva de reloj: se acepta
  });
});

describe('piezas', () => {
  it('clock y dayDiff', () => {
    expect(clock(at(2026, 1, 1, 3, 7))).toBe('03:07');
    expect(dayDiff(at(2026, 12, 23, 0, 1), at(2026, 12, 22, 23, 59))).toBe(1);
  });
});
