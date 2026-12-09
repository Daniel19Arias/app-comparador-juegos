import { beforeEach, describe, expect, it } from 'vitest';
import { clearGameStore, recallGame, rememberGames } from '../gameStore';
import type { GameResult } from '../grouping';

const g = (key: string): GameResult => ({ key, title: key, offers: [], best: null, mixedCurrency: false });

describe('gameStore', () => {
  beforeEach(() => clearGameStore());
  it('recuerda un juego y caduca a los 10 minutos', () => {
    rememberGames([g('hades')], 1000);
    expect(recallGame('hades', 2000)?.key).toBe('hades');
    expect(recallGame('hades', 1000 + 10 * 60 * 1000 + 1)).toBeNull();
    expect(recallGame('otro')).toBeNull();
  });
});
