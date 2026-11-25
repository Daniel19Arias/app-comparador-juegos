import { describe, expect, it } from 'vitest';
import { addRequested, loadRequested, parseRequested } from '../tracking';
import { createMemoryStorage } from '../favorites';

describe('tracking local', () => {
  it('parseRequested tolera basura', () => {
    expect(parseRequested(null)).toEqual([]);
    expect(parseRequested('{')).toEqual([]);
    expect(parseRequested(JSON.stringify(['a', 1, '', 'a', 'b']))).toEqual(['a', 'b']);
  });
  it('guarda sin duplicar y recupera', async () => {
    const st = createMemoryStorage();
    await addRequested(st, 'hades');
    await addRequested(st, 'hades');
    await addRequested(st, 'celeste');
    expect(await loadRequested(st)).toEqual(['celeste', 'hades']);
  });
});
