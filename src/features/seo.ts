import { madridDate } from '../lib/tz';

/** <title> de la pantalla de un juego: "Hades desde 12,99 € | Gangazo". Máx. ~60 caracteres de título de juego. */
export function gameTitleTag(title: string, bestPrice: string | null): string {
  const t = title.trim().slice(0, 60);
  return `${t}${bestPrice ? ` desde ${bestPrice}` : ''} | Gangazo`;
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
