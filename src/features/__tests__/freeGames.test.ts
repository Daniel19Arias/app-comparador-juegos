import { describe, expect, it } from 'vitest';
import { endsInText, parseFreeGame, parseFreeGames, spokenFreeGame } from '../freeGames';

// Miércoles 12:00 hora local.
const NOW = new Date(2025, 0, 15, 12, 0, 0).getTime();
const at = (days: number, h = 18) => new Date(2025, 0, 15 + days, h, 0, 0).toISOString();

const row = (over: Record<string, unknown> = {}) => ({
  title: 'Hades', store: 'epic', url: 'https://store.epicgames.com/p/hades', image_url: 'https://img.example/h.jpg',
  starts_at: at(-3), ends_at: at(3), ...over,
});

describe('parseFreeGame', () => {
  it('mapea una fila válida', () => {
    expect(parseFreeGame(row(), NOW)).toMatchObject({ title: 'Hades', store: 'epic', url: 'https://store.epicgames.com/p/hades', imageUrl: 'https://img.example/h.jpg' });
  });
  it('acepta ends_at e image_url nulos', () => {
    expect(parseFreeGame(row({ ends_at: null, image_url: null }), NOW)).toMatchObject({ endsAt: null, imageUrl: undefined });
  });
  it('descarta lo ya terminado, lo que aún no empezó y filas inválidas', () => {
    expect(parseFreeGame(row({ ends_at: at(-1) }), NOW)).toBeNull();
    expect(parseFreeGame(row({ starts_at: at(1) }), NOW)).toBeNull();
    expect(parseFreeGame(row({ store: 'nope' }), NOW)).toBeNull();
    expect(parseFreeGame(row({ url: 'javascript:alert(1)' }), NOW)).toBeNull();
    expect(parseFreeGame(row({ title: '  ' }), NOW)).toBeNull();
    expect(parseFreeGame(null, NOW)).toBeNull();
  });
});

describe('parseFreeGames', () => {
  it('descarta inválidas y duplicados, respeta el máximo', () => {
    const out = parseFreeGames([row(), row(), row({ title: 'Otro' }), { x: 1 }, row({ title: 'Viejo', ends_at: at(-2) })], NOW, 8);
    expect(out.map((g) => g.title)).toEqual(['Hades', 'Otro']);
    expect(parseFreeGames([row({ title: 'A' }), row({ title: 'B' })], NOW, 1)).toHaveLength(1);
  });
  it('devuelve [] si no es una lista', () => {
    expect(parseFreeGames({}, NOW)).toEqual([]);
    expect(parseFreeGames(null, NOW)).toEqual([]);
  });
});

describe('endsInText', () => {
  const t = (iso: string | null) => endsInText(iso ? Date.parse(iso) : null, NOW);
  it('hoy, mañana y N días', () => {
    expect(t(at(0, 23))).toBe('Termina hoy');
    expect(t(at(1, 1))).toBe('Termina mañana');
    expect(t(at(3))).toBe('Termina en 3 días');
    expect(t(at(7))).toBe('Termina en 7 días');
  });
  it('sin fecha o ya terminado: null', () => {
    expect(t(null)).toBeNull();
    expect(t(at(-1))).toBeNull();
    expect(endsInText(NOW, NOW)).toBeNull();
  });
});

describe('spokenFreeGame', () => {
  it('incluye día de la semana y tienda', () => {
    const g = parseFreeGame(row({ ends_at: at(1, 18) }), NOW)!;
    expect(spokenFreeGame(g, NOW)).toBe('Hades. Gratis hasta mañana en Epic Games. Abre la tienda');
    const g3 = parseFreeGame(row({ ends_at: at(3, 18) }), NOW)!;
    expect(spokenFreeGame(g3, NOW)).toMatch(/^Hades\. Gratis hasta el \S+ en Epic Games\. Abre la tienda$/);
  });
  it('sin fecha', () => {
    const g = parseFreeGame(row({ ends_at: null }), NOW)!;
    expect(spokenFreeGame(g, NOW)).toBe('Hades. Gratis en Epic Games. Abre la tienda');
  });
});
