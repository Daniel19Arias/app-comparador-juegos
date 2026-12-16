/** <title> de la pantalla de un juego: "Hades desde 12,99 € | Gangazo". Máx. ~60 caracteres de título de juego. */
export function gameTitleTag(title: string, bestPrice: string | null): string {
  const t = title.trim().slice(0, 60);
  return `${t}${bestPrice ? ` desde ${bestPrice}` : ''} | Gangazo`;
}
