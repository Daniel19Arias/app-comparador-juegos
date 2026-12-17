/**
 * El buscador de Nintendo no es un feed oficial y ya coló un precio falso (Hogwarts Legacy a 5,99 € cuando en la eShop
 * estaba a 17,99 €, −91 %). Un descuento por encima de este límite no se fía: no se muestra como oferta.
 */
export const NINTENDO_MAX_DISCOUNT_PCT = 80;

/** Descuento sospechoso: el precio actual es una fracción mínima del normal. */
export function isSuspectNintendoDiscount(price: number, regular: number | null): boolean {
  return regular !== null && regular > price && (1 - price / regular) * 100 > NINTENDO_MAX_DISCOUNT_PCT;
}
