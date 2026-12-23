import { madridDate } from '../lib/tz';

/** Lo que cabe en un resultado de búsqueda sin que lo corten. */
const TITLE_MAX = 60;

/**
 * <title> de la pantalla de un juego: «Hades desde 12,99 € | Gangazo», o «Hades: precio y ofertas | Gangazo» mientras no se sabe el
 * precio (es el que leen los buscadores). 60 caracteres como mucho: si no cabe, sobra primero la
 * marca y después el final del nombre; el precio se mantiene.
 */
export function gameTitleTag(title: string, bestPrice: string | null): string {
  const t = title.trim();
  const price = bestPrice ? ` desde ${bestPrice}` : '';
  const room = TITLE_MAX - price.length;
  if (t.length > room) return `${t.slice(0, room - 1).trimEnd()}…${price}`;
  const full = `${t}: precio y ofertas | Gangazo`;
  if (!price && full.length <= TITLE_MAX) return full;
  const branded = `${t}${price} | Gangazo`;
  return branded.length <= TITLE_MAX ? branded : `${t}${price}`;
}

/**
 * <title> de /gratis con el juego y la fecha REALES: «Gratis hoy 22 dic: Demonic Mahjong (Epic Games) | Gangazo».
 * Sin juegos vigentes devuelve null (se deja el título genérico).
 */
export function freeTitleTag(games: { title: string; store: string }[], now: number): string | null {
  if (games.length === 0) return null;
  let date = '';
  try { date = madridDate(now, { day: 'numeric', month: 'short' }).replace(/\./g, ''); } catch { /* sin fecha */ }
  const names: Record<string, string> = { epic: 'Epic Games', steam: 'Steam', gog: 'GOG', xbox: 'Xbox', playstation: 'PlayStation', nintendo: 'Nintendo' };
  const first = games[0];
  const more = games.length > 1 ? ` y ${games.length - 1} más` : '';
  return `Gratis hoy${date ? ` ${date}` : ''}: ${first.title.trim().slice(0, 50)} (${names[first.store] ?? first.store})${more} | Gangazo`;
}
