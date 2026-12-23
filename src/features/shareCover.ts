import covers from '../../data/share-covers.json';
import { normalizeTitle } from '../services/grouping';

const COVERS = new Map<string, number>(Object.entries(covers));

/** Portada apaisada (460x215) de un juego en la CDN de Steam. */
export const shareCoverUrl = (appId: number): string => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`;

/** Portada de una ficha sin consultar las tiendas (comprobada con `scripts/share-covers.ts`); null si no la sabemos. */
export function coverForKey(key: string): string | null {
  const id = COVERS.get(normalizeTitle(key));
  return id ? shareCoverUrl(id) : null;
}
