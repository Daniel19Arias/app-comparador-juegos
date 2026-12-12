import { describe, expect, it } from 'vitest';
import { parseSeen, planNotices, MAX_PER_RUN } from '../bgNotify';
import type { AlertHit } from '../alerts';
import type { FreeGame } from '../freeGames';

const money = (n: number, c: string) => `${n.toFixed(2)} ${c}`;
const hit = (key: string, price: number, store = 'GOG'): AlertHit => ({ alert: { key, title: key, target: 10, currency: 'EUR' }, price, store, url: `https://x/${key}` });
const free = (key: string): FreeGame => ({ key, title: key, store: 'epic', url: `https://e/${key}`, endsAt: null });

describe('planNotices', () => {
  it('avisa de un precio cumplido y de un gratis nuevo', () => {
    const r = planNotices({ hits: [hit('hades', 9)], free: [free('doom')], seen: [] }, money);
    expect(r.notices.map((n) => n.title)).toEqual(['hades cumple tu aviso', 'Gratis: doom']);
    expect(r.seen).toHaveLength(2);
  });
  it('no repite lo ya avisado, pero sí si cambia el precio', () => {
    const first = planNotices({ hits: [hit('hades', 9)], free: [free('doom')], seen: [] }, money);
    expect(planNotices({ hits: [hit('hades', 9)], free: [free('doom')], seen: first.seen }, money).notices).toEqual([]);
    expect(planNotices({ hits: [hit('hades', 7)], free: [], seen: first.seen }, money).notices).toHaveLength(1);
  });
  it('envía como máximo MAX_PER_RUN y deja el resto para la siguiente', () => {
    const r = planNotices({ hits: [], free: ['a', 'b', 'c', 'd', 'e'].map(free), seen: [] }, money);
    expect(r.notices).toHaveLength(MAX_PER_RUN);
    expect(planNotices({ hits: [], free: ['a', 'b', 'c', 'd', 'e'].map(free), seen: r.seen }, money).notices.map((n) => n.id)).toEqual(['f|d', 'f|e']);
  });
});

describe('parseSeen', () => {
  it('tolera basura', () => {
    expect(parseSeen(null)).toEqual([]);
    expect(parseSeen('{no')).toEqual([]);
    expect(parseSeen('[1,"a"]')).toEqual(['a']);
  });
});

import { lowestNotified as ln } from '../bgNotify';
import { it as it3, expect as expect3 } from 'vitest';
it3('lowestNotified saca el menor precio avisado de un juego', () => {
  expect3(ln(['a|hades|20|steam', 'a|hades|15.5|gog', 'a|celeste|3|steam'], 'hades')).toBe(15.5);
  expect3(ln(['a|celeste|3|steam'], 'hades')).toBeNull();
});
