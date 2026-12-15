import { describe, expect, it } from 'vitest';
import { newDeviceId, pingDue, utcDay } from '../appPing';

describe('appPing', () => {
  it('toca enviar si no hay envío previo o es de otro día', () => {
    expect(pingDue(null, '2026-12-15')).toBe(true);
    expect(pingDue('2026-12-14', '2026-12-15')).toBe(true);
    expect(pingDue('2026-12-15', '2026-12-15')).toBe(false);
  });
  it('el día es UTC en formato AAAA-MM-DD', () => {
    expect(utcDay(new Date('2026-12-15T23:59:59Z'))).toBe('2026-12-15');
  });
  it('el identificador son 32 letras o dígitos y cambia', () => {
    const a = newDeviceId();
    expect(a).toMatch(/^[a-z0-9]{32}$/);
    expect(newDeviceId()).not.toBe(a);
  });
});
