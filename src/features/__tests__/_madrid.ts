import { madridParts } from '../../lib/tz';

/** Instante (ms) para una hora de pared de Madrid, con mes 0-11 como `new Date(y, m, d, h, min)`. Independiente de la zona del proceso. */
export function madrid(y: number, m: number, d: number, h = 0, min = 0): number {
  for (const off of [1, 2]) {
    const t = Date.UTC(y, m, d, h - off, min);
    const p = madridParts(t);
    if (p.y === y && p.m === m + 1 && p.d === d && p.h === h && p.min === min) return t;
  }
  throw new Error('hora de Madrid inexistente');
}
