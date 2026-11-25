import { describe, expect, it } from 'vitest';
import { createAsyncStorageAdapter, loadFavorites, saveFavorites, snapshotOf } from '../favorites';
import { loadAlerts, saveAlerts } from '../alerts';

const fake = () => {
  const data = new Map<string, string>();
  return { data, getItem: async (k: string) => data.get(k) ?? null, setItem: async (k: string, v: string) => void data.set(k, v) };
};

describe('createAsyncStorageAdapter', () => {
  it('guarda y recupera favoritos y avisos (como tras reabrir la app)', async () => {
    const backing = fake();
    const first = createAsyncStorageAdapter(backing);
    await saveFavorites(first, [snapshotOf({ key: 'hades', title: 'Hades' })]);
    await saveAlerts(first, [{ key: 'hades', title: 'Hades', target: 10, currency: 'EUR' }]);
    // "reabrir": un adaptador nuevo sobre el mismo almacén
    const second = createAsyncStorageAdapter(backing);
    expect((await loadFavorites(second)).map((f) => f.key)).toEqual(['hades']);
    expect((await loadAlerts(second))[0].target).toBe(10);
  });

  it('una lectura que falla equivale a vacío', async () => {
    const broken = createAsyncStorageAdapter({ getItem: async () => { throw new Error('x'); }, setItem: async () => {} });
    expect(await loadFavorites(broken)).toEqual([]);
  });

  it('una escritura que falla devuelve false y no lanza', async () => {
    const broken = createAsyncStorageAdapter({ getItem: async () => null, setItem: async () => { throw new Error('cuota'); } });
    expect(await saveFavorites(broken, [])).toBe(false);
  });
});
