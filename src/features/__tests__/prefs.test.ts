import { describe, it, expect } from 'vitest';
import { parsePrefs, loadPrefs, savePrefs, DEFAULT_PREFS } from '../prefs';
import { createMemoryStorage } from '../favorites';

describe('preferencias de la lista', () => {
  it('valida lo guardado y cae al valor por defecto si está roto', () => {
    expect(parsePrefs('{"sort":"price","hideExtras":true}')).toEqual({ sort: 'price', hideExtras: true });
    expect(parsePrefs('{"sort":"raro"}')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('no es json')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
  });
  it('guarda y recupera', async () => {
    const st = createMemoryStorage();
    expect(await loadPrefs(st)).toEqual(DEFAULT_PREFS);
    await savePrefs(st, { sort: 'savings', hideExtras: true });
    expect(await loadPrefs(st)).toEqual({ sort: 'savings', hideExtras: true });
  });
});
