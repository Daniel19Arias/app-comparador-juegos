import { describe, it, expect } from 'vitest';
import { runPush, buildPayload, untilText, type PushDeps, type PendingGame } from '../pushSend';
import { urlBase64ToBytes, parseSubscription } from '../../features/push';

const game: PendingGame = { store_id: 'epic', store_game_id: 'a', title: 'Strange Antiquities', ends_at: '2026-12-10T16:00:00.000Z' };
const subs = [1, 2, 3].map((i) => ({ endpoint: `https://p/${i}`, p256dh: 'k', auth: 'a' }));

function deps(over: Partial<PushDeps> = {}): PushDeps & { sentTo: string[]; deleted: string[]; marked: PendingGame[][] } {
  const r = { sentTo: [] as string[], deleted: [] as string[], marked: [] as PendingGame[][] };
  return {
    ...r,
    fetchPending: async () => [game],
    fetchSubs: async () => subs,
    send: async (s) => { r.sentTo.push(s.endpoint); return 'ok'; },
    deleteSub: async (e) => { r.deleted.push(e); },
    markNotified: async (g) => { r.marked.push(g); },
    log: () => {},
    ...over,
  };
}

describe('runPush', () => {
  it('envía a todos y marca avisado', async () => {
    const d = deps();
    expect(await runPush(d)).toBe(3);
    expect(d.sentTo).toEqual(['https://p/1', 'https://p/2', 'https://p/3']);
    expect(d.marked).toEqual([[game]]);
  });
  it('sin suscriptores marca igualmente', async () => {
    const d = deps({ fetchSubs: async () => [] });
    expect(await runPush(d)).toBe(0);
    expect(d.marked).toHaveLength(1);
  });
  it('sin juegos nuevos no hace nada', async () => {
    const d = deps({ fetchPending: async () => [] });
    expect(await runPush(d)).toBe(0);
    expect(d.marked).toHaveLength(0);
  });
  it('borra las suscripciones caducadas y sigue con las demás', async () => {
    const d = deps({ send: async (s) => (s.endpoint.endsWith('2') ? 'gone' : 'ok') });
    expect(await runPush(d)).toBe(2);
    expect(d.deleted).toEqual(['https://p/2']);
  });
  it('un error de envío no impide marcar', async () => {
    const d = deps({ send: async () => 'error' });
    expect(await runPush(d)).toBe(0);
    expect(d.marked).toHaveLength(1);
  });
});

describe('texto del aviso', () => {
  it('incluye título y fecha límite', () => {
    expect(JSON.parse(buildPayload(game))).toEqual({ title: 'Gratis en Epic Games', body: 'Strange Antiquities, hasta el 10 dic', url: '/' });
  });
  it('sin fecha válida no añade nada', () => {
    expect(untilText(null)).toBe('');
    expect(untilText('basura')).toBe('');
  });
});

describe('cliente push', () => {
  it('decodifica base64url', () => {
    expect(Array.from(urlBase64ToBytes('AQID'))).toEqual([1, 2, 3]);
    expect(Array.from(urlBase64ToBytes('-_8'))).toEqual([251, 255]);
  });
  it('parsea la suscripción y rechaza lo incompleto', () => {
    expect(parseSubscription({ endpoint: 'https://x', keys: { p256dh: 'p', auth: 'a' } })).toEqual({ endpoint: 'https://x', p256dh: 'p', auth: 'a' });
    expect(parseSubscription({ endpoint: 'http://x', keys: { p256dh: 'p', auth: 'a' } })).toBeNull();
    expect(parseSubscription({ endpoint: 'https://x', keys: { p256dh: 'p' } })).toBeNull();
    expect(parseSubscription(null)).toBeNull();
  });
});
