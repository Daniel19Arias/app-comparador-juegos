import { matchRank, normalizeTitle } from '../services/grouping';
import { correctQuery, expandNickname } from '../services/searchQuery';

export interface Suggestion { title: string; kind: 'recent' | 'game' }

export const MAX_SUGGESTIONS = 6;

/** Juegos que se ofrecen con el cuadro vacío y sin búsquedas recientes (lista editorial). */
export const POPULAR = ['Elden Ring', 'Hades', 'Baldur\'s Gate 3', 'Cyberpunk 2077', 'Stardew Valley', 'Hollow Knight'];

/**
 * Sugerencias para el buscador: sin texto, las búsquedas recientes; con texto, recientes y juegos conocidos
 * cuyo título empieza por lo escrito o contiene una palabra que empieza por ello (sin acentos ni mayúsculas).
 * No devuelve el título idéntico a lo ya escrito.
 */
export function suggest(query: string, recent: string[], catalog: string[], max = MAX_SUGGESTIONS, fallback: string[] = []): Suggestion[] {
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
    if (out.length === 0) for (const p of fallback) push(p, 'game');
    return out;
  }
  const matches = (title: string) => {
    const n = normalizeTitle(title);
    return n.startsWith(q) || n.split(' ').some((w) => w.startsWith(q)) || (q.includes(' ') && n.includes(q));
  };
  for (const r of recent) if (matches(r)) push(r, 'recent');
  const rank = (t: string) => (normalizeTitle(t).startsWith(q) ? 0 : 1);
  for (const t of [...catalog].filter(matches).sort((a, b) => rank(a) - rank(b) || a.length - b.length)) push(t, 'game');
  // Apodos («bg3») y, si no ha salido nada, erratas («sequiro») y números en cifras («dark souls 3»).
  const other = expandNickname(query) ?? (out.length === 0 && q.length >= 4 ? correctQuery(query) ?? query : null);
  if (other) for (const t of catalog.filter((x) => matchRank(x, other) <= 2)) push(t, 'game');
  return out;
}
