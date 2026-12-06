import { normalizeTitle } from '../services/grouping';
import type { Release } from './releases';

/** Lo que sabemos del usuario, solo de este dispositivo. Todo en texto libre. */
export interface Profile {
  favorites: string[]; // títulos
  alerts: string[]; // títulos con aviso de precio
  searches: string[]; // más reciente primero
}

export type Reason = 'favorite' | 'alert' | 'search' | 'hype' | 'recent' | 'soon';

export interface Featured {
  release: Release;
  reason: Reason;
  score: number;
}

const DAY = 86_400_000;
const HYPE_FADE_DAYS = 30;
const days = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY);

/** ¿El texto del usuario se refiere a este lanzamiento? Todas las palabras del término (≥2 letras) deben aparecer en el título o en un alias. */
export function matchesTerm(r: Pick<Release, 'title' | 'aliases'>, term: string): boolean {
  const words = normalizeTitle(term).split(' ').filter((w) => w.length >= 2 || /\d/.test(w));
  if (!words.length) return false;
  return [r.title, ...(r.aliases ?? [])].some((name) => {
    const have = new Set(normalizeTitle(name).split(' '));
    return words.every((w) => have.has(w));
  });
}

const anyMatch = (r: Release, terms: string[]) => terms.some((t) => matchesTerm(r, t));

/**
 * Puntuación de un lanzamiento. Lo personal pesa más que el «hype» editorial; el hype es un número
 * manual (0-100) de data/upcoming.json, NO una medida real (las tiendas no publican deseados).
 * Cuanto más cerca de hoy, más puntos.
 */
export function scoreRelease(r: Release, p: Profile, today: string): { score: number; reason: Reason } {
  let score = 0;
  let reason: Reason = r.kind === 'new' ? 'recent' : 'soon';
  const personal: [Reason, number][] = [
    ['favorite', anyMatch(r, p.favorites) ? 100 : 0],
    ['alert', anyMatch(r, p.alerts) ? 90 : 0],
    ['search', anyMatch(r, p.searches) ? 70 : 0],
  ];
  const best = personal.reduce((a, b) => (b[1] > a[1] ? b : a));
  if (best[1] > 0) {
    score += best[1];
    reason = best[0];
  }
  const d = r.releaseDate ? days(today, r.releaseDate) : null; // negativo = ya salió
  // El hype se apaga en los 30 días siguientes al lanzamiento: un juego ya salido deja paso al siguiente.
  const fade = r.kind === 'new' && d != null ? Math.max(0, 1 - Math.max(0, -d) / HYPE_FADE_DAYS) : 1;
  const hype = Math.max(0, Math.min(100, r.hype ?? 0)) * fade;
  score += hype * 0.6;
  if (hype >= 70 && best[1] === 0) reason = 'hype';
  if (r.releaseDate && d != null) {
    if (r.kind === 'new') score += Math.max(0, 20 - Math.max(0, -d) * 0.5); // los últimos 40 días
    else if (d >= 0) score += Math.max(0, 20 - d / 6); // los próximos 120 días
  }
  if (r.imageUrl) score += 3;
  return { score, reason };
}

/** El mejor lanzamiento para este usuario; null si no hay candidatos. Desempata por título para ser estable. */
export function pickFeatured(releases: Release[], p: Profile, today: string = new Date().toISOString().slice(0, 10)): Featured | null {
  let best: Featured | null = null;
  for (const release of releases) {
    const { score, reason } = scoreRelease(release, p, today);
    if (!best || score > best.score || (score === best.score && release.title < best.release.title)) best = { release, reason, score };
  }
  return best;
}

export function reasonText(f: Featured, p: Profile): string {
  switch (f.reason) {
    case 'favorite': return 'Lo tienes en tus favoritos';
    case 'alert': return 'Tienes un aviso de precio de este juego';
    case 'search': {
      const q = p.searches.find((t) => matchesTerm(f.release, t));
      return q ? `Lo has buscado: «${q}»` : 'Coincide con tus búsquedas';
    }
    case 'hype': return 'Uno de los más esperados';
    case 'recent': return 'Lanzamiento reciente';
    default: return 'Próximo lanzamiento';
  }
}
