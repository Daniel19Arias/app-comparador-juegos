import { normalizeTitle } from '../services/grouping';

export interface Suggestion { title: string; kind: 'recent' | 'game' }

export const MAX_SUGGESTIONS = 6;

/**
 * Sugerencias para el buscador: sin texto, las búsquedas recientes; con texto, recientes y juegos conocidos
 * cuyo título empieza por lo escrito o contiene una palabra que empieza por ello (sin acentos ni mayúsculas).
 * No devuelve el título idéntico a lo ya escrito.
 */
export function suggest(query: string, recent: string[], catalog: string[], max = MAX_SUGGESTIONS): Suggestion[] {
  const q = normalizeTitle(query);
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  const push = (title: string, kind: Suggestion['kind']) => {
    const n = normalizeTitle(title);
    if (!n || n === q || seen.has(n) || out.length >= max) return;
    seen.add(n);
    out.push({ title, kind });
  };
  if (!q) {
    for (const r of recent) push(r, 'recent');
    return out;
  }
  const matches = (title: string) => {
    const n = normalizeTitle(title);
    return n.startsWith(q) || n.split(' ').some((w) => w.startsWith(q)) || (q.includes(' ') && n.includes(q));
  };
  for (const r of recent) if (matches(r)) push(r, 'recent');
  const rank = (t: string) => (normalizeTitle(t).startsWith(q) ? 0 : 1);
  for (const t of [...catalog].filter(matches).sort((a, b) => rank(a) - rank(b) || a.length - b.length)) push(t, 'game');
  return out;
}
