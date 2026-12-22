export interface PendingGame {
  store_id: string;
  store_game_id: string;
  title: string;
  ends_at: string | null;
}
export interface PushSub { endpoint: string; p256dh: string; auth: string }

export interface PushDeps {
  /** Juegos gratis ya vigentes y aún sin avisar. */
  fetchPending: () => Promise<PendingGame[]>;
  fetchSubs: () => Promise<PushSub[]>;
  /** Devuelve 'gone' si el navegador ya no acepta ese endpoint (404/410): se borra la suscripción. */
  send: (sub: PushSub, payload: string) => Promise<'ok' | 'gone' | 'error'>;
  deleteSub: (endpoint: string) => Promise<void>;
  markNotified: (games: PendingGame[]) => Promise<void>;
  log: (msg: string) => void;
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** «hasta el 10 dic» (UTC); vacío si no hay fecha. */
export function untilText(endsAt: string | null): string {
  const d = endsAt ? new Date(endsAt) : null;
  return d && !Number.isNaN(d.getTime()) ? `, hasta el ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : '';
}

export function buildPayload(g: PendingGame): string {
  return JSON.stringify({ title: 'Gratis en Epic Games', body: `${g.title}${untilText(g.ends_at)}`, url: '/' });
}

/**
 * Avisa de los juegos gratis nuevos a todas las suscripciones y los marca como avisados (también sin suscriptores,
 * para no avisar de golpe de lo antiguo al primer suscriptor). Un fallo de envío no impide marcar: no se repite.
 * Devuelve cuántas notificaciones se enviaron.
 */
export async function runPush(d: PushDeps): Promise<number> {
  const games = await d.fetchPending();
  if (games.length === 0) return 0;
  const subs = await d.fetchSubs();
  let sent = 0;
  for (const g of games) {
    const payload = buildPayload(g);
    for (const sub of subs) {
      const r = await d.send(sub, payload);
      if (r === 'ok') sent++;
      else if (r === 'gone') await d.deleteSub(sub.endpoint);
    }
    d.log(`  push | ${g.title} | ${subs.length} suscriptores`);
  }
  await d.markNotified(games);
  return sent;
}
