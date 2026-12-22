import { beforeEach, describe, expect, it } from 'vitest';
import { clearGameStore, recallGame, recallSearch, rememberGames } from '../gameStore';
import type { GameResult } from '../grouping';

const g = (key: string): GameResult => ({ key, title: key, offers: [], best: null, mixedCurrency: false });

describe('gameStore', () => {
  beforeEach(() => clearGameStore());
  it('recuerda de qué país son los precios', () => {
    rememberGames([g('hades')], 1000, { country: 'ES' });
    expect(recallSearch('hades', 1001)?.country).toBe('ES');
  });
  it('recuerda un juego y caduca a los 10 minutos', () => {
    rememberGames([g('hades')], 1000);
    expect(recallGame('hades', 2000)?.key).toBe('hades');
    expect(recallGame('hades', 1000 + 10 * 60 * 1000 + 1)).toBeNull();
    expect(recallGame('otro')).toBeNull();
  });
  it('recuerda también qué tiendas fallaron y si la búsqueda había acabado', () => {
    const failed = [{ store: 'steam' as const, name: 'Steam', reason: 'x' }];
    rememberGames([g('hades')], 1000, { failed, complete: false });
    expect(recallSearch('hades', 2000)).toMatchObject({ failed, complete: false });
  });
});
