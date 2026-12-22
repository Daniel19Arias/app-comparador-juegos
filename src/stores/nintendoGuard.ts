/**
 * El buscador de Nintendo no es un feed oficial y ya coló un precio falso (Hogwarts Legacy a 5,99 € cuando en la eShop
 * estaba a 17,99 €, −91 %). Un descuento por encima de este límite no se fía: no se muestra como oferta.
 */
export const NINTENDO_MAX_DISCOUNT_PCT = 80;

/** Descuento sospechoso: el precio actual es una fracción mínima del normal. */
export function isSuspectNintendoDiscount(price: number, regular: number | null): boolean {
  return regular !== null && regular > price && (1 - price / regular) * 100 > NINTENDO_MAX_DISCOUNT_PCT;
}

/**
 * Precio normal COMPROBADO, o null. La ficha de un juego junta varias ediciones: `price_regular_f` y el descuento anunciado son de la
 * más cara y `price_lowest_f`, de la más barata. Restarlos inventaba rebajas («WWE 2K25», −53 % sin estar de oferta; 24 de 94 ofertas
 * el 22-dic-2026). Solo se da por bueno si el descuento que anuncia Nintendo cuadra con esos dos precios.
 */
export function trustedNintendoRegular(price: number, regular: number | null, hasDiscount: boolean, announcedPct: number | null): number | null {
  if (regular === null || regular < price) return null;
  if (regular === price) return regular;
  if (!hasDiscount || announcedPct === null) return null;
  return Math.abs((1 - price / regular) * 100 - announcedPct) <= 1 ? regular : null;
}

/**
 * Las ofertas de Nintendo guardadas antes de esta fecha llevan un precio normal sin comprobar: no se enseñan. La base solo sirve
 * ofertas vistas en las últimas 72 h, así que desde el 26-dic-2026 esto ya no descarta nada y se puede borrar.
 */
export const NINTENDO_TRUSTED_SINCE = Date.parse('2026-12-23T00:00:00Z');
