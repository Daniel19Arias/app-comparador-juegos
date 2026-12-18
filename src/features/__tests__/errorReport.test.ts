import { describe, it, expect } from 'vitest';
import { sanitizeError, shouldReport, MAX_REPORTS_PER_SESSION } from '../errorReport';

describe('informe de fallos', () => {
  it('quita cadenas de consulta y reduce rutas al nombre de archivo', () => {
    const e = new Error('fallo en https://x.supabase.co/rest/v1/rpc?apikey=SECRETO&q=1');
    e.stack = 'Error: x\n    at f (/home/user/app/src/a/b.ts:10:5)\n    at g (file:///var/mobile/c.js:1:1)';
    const r = sanitizeError(e);
    expect(r.message).not.toContain('SECRETO');
    expect(r.stack).not.toContain('/home/user');
    expect(r.stack).toContain('b.ts:10:5');
  });
  it('recorta mensaje y pila y acepta valores que no son Error', () => {
    const r = sanitizeError({ message: 'a'.repeat(900), stack: Array(30).fill('linea').join('\n') });
    expect(r.message.length).toBe(300);
    expect(r.stack.split('\n').length).toBe(8);
    expect(sanitizeError('texto').message).toBe('texto');
    expect(sanitizeError(undefined).message).toBe('error desconocido');
  });
  it('no repite el mismo mensaje y limita por sesión', () => {
    const seen = new Set<string>(['igual']);
    expect(shouldReport('igual', seen)).toBe(false);
    expect(shouldReport('otro', seen)).toBe(true);
    for (let i = 0; i < MAX_REPORTS_PER_SESSION; i++) seen.add(`m${i}`);
    expect(shouldReport('nuevo', seen)).toBe(false);
  });
});

import { resultsAnnouncement } from '../../lib/announce';
describe('anuncio de resultados', () => {
  it('concuerda en singular y plural', () => {
    expect(resultsAnnouncement(0)).toBe('Sin resultados');
    expect(resultsAnnouncement(1)).toBe('1 juego encontrado');
    expect(resultsAnnouncement(7)).toBe('7 juegos encontrados');
  });
});
