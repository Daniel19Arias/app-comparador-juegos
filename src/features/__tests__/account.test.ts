import { describe, expect, it } from 'vitest';
import { authErrorMessage, emailFromJwt, isExpiring, isValidEmail, isValidPassword, parseSession, sessionFromFragment, sessionFromResponse } from '../session';
import { isSyncKey, mergeKey, unionLists } from '../syncMerge';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const jwt = (email: string) => `x.${b64({ email })}.y`;

describe('sesión', () => {
  it('lee la respuesta de GoTrue', () => {
    const s = sessionFromResponse({ access_token: 'a', refresh_token: 'r', expires_in: 100, user: { email: 'a@b.es' } }, 1000);
    expect(s).toEqual({ accessToken: 'a', refreshToken: 'r', expiresAt: 1100, email: 'a@b.es' });
    expect(sessionFromResponse({ user: {} })).toBeNull(); // registro sin sesión (hay que confirmar el correo)
    expect(sessionFromResponse(null)).toBeNull();
  });
  it('lee el fragmento de la vuelta de Google', () => {
    const t = jwt('g@x.com');
    const s = sessionFromFragment(`comparadorjuegos://cuenta#access_token=${t}&refresh_token=r&expires_in=60`, 10);
    expect(s).toMatchObject({ refreshToken: 'r', expiresAt: 70, email: 'g@x.com' });
    expect(sessionFromFragment('https://x/cuenta')).toBeNull();
    expect(sessionFromFragment('https://x/cuenta#error=denied')).toBeNull();
    expect(emailFromJwt('basura')).toBe('');
  });
  it('detecta la caducidad y parsea lo guardado', () => {
    const s = { accessToken: 'a', refreshToken: 'r', expiresAt: 100, email: '' };
    expect(isExpiring(s, 50)).toBe(true);
    expect(isExpiring(s, 10)).toBe(false);
    expect(parseSession(JSON.stringify(s))).toEqual(s);
    expect(parseSession('')).toBeNull();
    expect(parseSession('{rota')).toBeNull();
  });
  it('mensajes de error en español', () => {
    expect(authErrorMessage(400, { error_code: 'invalid_credentials' })).toMatch(/incorrectos/);
    expect(authErrorMessage(422, { error_code: 'user_already_exists' })).toMatch(/ya tiene cuenta/);
    expect(authErrorMessage(429, {})).toMatch(/Demasiados/);
    expect(authErrorMessage(500, {})).toMatch(/Inténtalo/);
  });
  it('valida correo y contraseña', () => {
    expect(isValidEmail('a@b.es')).toBe(true);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidPassword('1234567')).toBe(false);
    expect(isValidPassword('12345678')).toBe(true);
  });
});

describe('fusión de datos sincronizados', () => {
  const remote = (value: string, updatedAt = '2026-12-10T00:00:00Z') => ({ value, updatedAt });
  it('solo las claves previstas se sincronizan', () => {
    expect(isSyncKey('favorites.v1')).toBe(true);
    expect(isSyncKey('session.v1')).toBe(false);
  });
  it('une listas sin duplicar por key o por valor', () => {
    expect(unionLists([{ key: 'a' }, { key: 'b' }], [{ key: 'b', x: 1 }, { key: 'c' }])).toEqual([{ key: 'a' }, { key: 'b' }, { key: 'c' }]);
    expect(unionLists(['a'], ['a', 'b'])).toEqual(['a', 'b']);
  });
  it('sin dato remoto sube lo local; sin local toma lo remoto', () => {
    expect(mergeKey('["a"]', undefined, undefined)).toEqual({ local: null, push: '["a"]' });
    expect(mergeKey(null, undefined, remote('["b"]'))).toEqual({ local: '["b"]', push: null });
  });
  it('primera vez con la cuenta: une lo local y lo remoto', () => {
    const r = mergeKey('["a"]', undefined, remote('["b"]'));
    expect(JSON.parse(r.local as string)).toEqual(['a', 'b']);
    expect(r.push).toBe(r.local);
  });
  it('después gana lo más reciente (así un borrado no resucita)', () => {
    expect(mergeKey('["a"]', '2026-12-11T00:00:00Z', remote('["a","b"]'))).toEqual({ local: null, push: '["a"]' });
    expect(mergeKey('["a"]', '2026-12-09T00:00:00Z', remote('["a","b"]'))).toEqual({ local: '["a","b"]', push: null });
    expect(mergeKey('["a"]', '2026-12-10T00:00:00Z', remote('["b"]'))).toEqual({ local: null, push: null });
  });
  it('iguales: no hace nada', () => {
    expect(mergeKey('["a"]', undefined, remote('["a"]'))).toEqual({ local: null, push: null });
  });
});

import { cleanFeedback, feedbackError } from '../feedback';
describe('comentarios', () => {
  it('valida el texto', () => {
    expect(cleanFeedback('  hola  ')).toBeNull();
    expect(cleanFeedback('  una idea  ')).toBe('una idea');
    expect(cleanFeedback('x'.repeat(1001))).toBeNull();
  });
  it('traduce el resultado de la función', () => {
    expect(feedbackError('ok')).toBeNull();
    expect(feedbackError('rate')).toMatch(/mañana/);
    expect(feedbackError('invalid')).toMatch(/entre 5 y 1000/);
    expect(feedbackError('lo-que-sea')).toMatch(/No se pudo enviar/);
  });
});
