import { describe, it, expect } from 'vitest';
import { suggest } from '../suggest';

const catalog = ['Hades', 'Hades II', 'Hollow Knight', 'Call of Duty: Black Ops 6', 'Elden Ring', 'Persona 5 Royal'];

describe('suggest', () => {
  it('sin texto: solo recientes', () => {
    expect(suggest('', ['gta 6', 'hades'], catalog).map((s) => s.title)).toEqual(['gta 6', 'hades']);
    expect(suggest('  ', [], catalog)).toEqual([]);
  });
  it('por inicio de título y de palabra, sin acentos ni mayúsculas', () => {
    expect(suggest('hád', [], catalog).map((s) => s.title)).toEqual(['Hades', 'Hades II']);
    expect(suggest('ring', [], catalog).map((s) => s.title)).toEqual(['Elden Ring']);
    expect(suggest('black ops', [], catalog).map((s) => s.title)).toEqual(['Call of Duty: Black Ops 6']);
  });
  it('lo reciente va primero, sin duplicados ni lo ya escrito', () => {
    const out = suggest('hades', ['Hades'], catalog);
    expect(out.map((s) => s.title)).toEqual(['Hades II']);
    const out2 = suggest('ha', ['hades 3'], catalog);
    expect(out2[0]).toEqual({ title: 'hades 3', kind: 'recent' });
  });
  it('respeta el máximo', () => {
    expect(suggest('', Array.from({ length: 20 }, (_, i) => `juego ${i}`), catalog)).toHaveLength(6);
  });

  it('sin texto ni recientes ofrece los populares', () => {
    expect(suggest('', [], [], 6, ['Hades', 'Celeste']).map((s) => s.title)).toEqual(['Hades', 'Celeste']);
    expect(suggest('', ['Doom'], [], 6, ['Hades']).map((s) => s.title)).toEqual(['Doom']);
  });
});
