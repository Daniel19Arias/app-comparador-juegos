import { describe, expect, it } from 'vitest';
import { parseSales, releaseCountdown, saleRange } from '../sales';

const at = (d: string) => Date.parse(`${d}T12:00:00Z`);
const json = {
  events: [
    { title: 'Invierno', kind: 'sale', from: '2026-12-17', until: '2027-01-04', url: 'https://store.steampowered.com/specials' },
    { title: 'Fest', kind: 'fest', from: '2027-02-22', until: '2027-03-01' },
    { title: 'Pasado', kind: 'sale', from: '2026-06-25', until: '2026-07-09' },
    { title: 'Malo', kind: 'sale', from: 'x', until: '2027-01-01' },
    { title: 'Invertido', kind: 'sale', from: '2027-01-10', until: '2027-01-01' },
  ],
};

describe('parseSales', () => {
  it('muestra lo que empieza pronto y descarta lo pasado y lo inválido', () => {
    const r = parseSales(json, at('2026-12-09'));
    expect(r.map((e) => e.title)).toEqual(['Invierno']);
    expect(r[0].active).toBe(false);
    expect(r[0].status).toBe('Empieza en 8 días');
  });
  it('lo vigente va primero y cuenta los días que quedan', () => {
    const r = parseSales(json, at('2027-01-02'));
    expect(r[0].status).toBe('Termina en 2 días');
    expect(r[0].active).toBe(true);
  });
  it('termina hoy / mañana y empieza mañana', () => {
    expect(parseSales(json, at('2027-01-04'))[0].status).toBe('Termina hoy');
    expect(parseSales(json, at('2027-01-03'))[0].status).toBe('Termina mañana');
    expect(parseSales(json, at('2026-12-16'))[0].status).toBe('Empieza mañana');
  });
  it('un evento lejano no sale, y una entrada que no es lista da []', () => {
    expect(parseSales(json, at('2026-10-01'))).toEqual([]);
    expect(parseSales(null, at('2026-12-09'))).toEqual([]);
  });
  it('rango legible', () => {
    const [e] = parseSales(json, at('2026-12-09'));
    expect(saleRange(e)).toMatch(/17 dic.*4 ene/);
  });
});

describe('releaseCountdown', () => {
  it('solo con fecha confirmada y futura', () => {
    expect(releaseCountdown('2027-02-23', true, '2026-12-09')).toBe('faltan 76 días');
    expect(releaseCountdown('2026-12-10', true, '2026-12-09')).toBe('sale mañana');
    expect(releaseCountdown('2026-12-09', true, '2026-12-09')).toBe('sale hoy');
    expect(releaseCountdown('2027-02-23', false, '2026-12-09')).toBeNull();
    expect(releaseCountdown('2026-11-19', true, '2026-12-09')).toBeNull();
    expect(releaseCountdown(null, true, '2026-12-09')).toBeNull();
  });
});
