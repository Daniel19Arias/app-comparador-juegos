import { describe, it, expect } from 'vitest';
import { parsePrime, primeWhen } from '../prime';

const list = {
  claimUrl: 'https://luna.amazon.com/claims',
  games: [
    { title: 'Uno', from: '2026-12-03', redeemOn: 'epic' },
    { title: 'Dos', from: '2026-12-10', redeemOn: 'epic' },
    { title: 'Tres', from: '2026-12-29', redeemOn: 'gog' },
    { title: 'Viejo', from: '2026-10-01', redeemOn: 'epic' },
    { title: 'Con fin', from: '2026-11-20', until: '2026-12-12', redeemOn: 'gog' },
    { title: 'Roto', from: 'ayer', redeemOn: 'epic' },
    { title: 'Sin tienda', from: '2026-12-03', redeemOn: 'otra' },
  ],
};
const at = (d: string) => Date.parse(`${d}T12:00:00Z`);

describe('parsePrime', () => {
  it('muestra lo canjeable (lo más nuevo primero) y lo que llega en ≤10 días', () => {
    const r = parsePrime(list, at('2026-12-06'));
    expect(r.games.map((g) => [g.title, g.available])).toEqual([['Uno', true], ['Con fin', true], ['Dos', false]]);
  });
  it('oculta lo caducado (fecha límite o 35 días sin ella) y lo inválido', () => {
    const r = parsePrime(list, at('2026-12-13'));
    expect(r.games.map((g) => g.title)).toEqual(['Dos', 'Uno']);
  });
  it('el último llega cuando faltan ≤10 días', () => {
    expect(parsePrime(list, at('2026-12-20')).games.map((g) => g.title)).toContain('Tres');
    expect(parsePrime(list, at('2026-12-06')).games.map((g) => g.title)).not.toContain('Tres');
  });
  it('datos rotos no lanzan', () => {
    expect(parsePrime(null, 0).games).toEqual([]);
    expect(parsePrime({ games: 3, claimUrl: 'http://x' }, 0).claimUrl).toBe('https://luna.amazon.com/claims');
  });
});

describe('primeWhen', () => {
  it('describe disponibilidad y llegada', () => {
    const [uno, , dos] = parsePrime(list, at('2026-12-06')).games;
    expect(primeWhen(uno)).toBe('Disponible desde el 3 dic 2026');
    expect(primeWhen(dos)).toBe('Llega el 10 dic 2026');
  });
});
