import extras from '../../data/deal-extras.json';
import { isAddOn, normalizeTitle } from '../services/grouping';

/** Títulos que Steam clasifica como DLC, banda sonora… (comprobados uno a uno con `scripts/deal-extras.ts`). */
const VERIFIED = new Set((extras as { titles: string[] }).titles);
/** Lotes de una tienda: «… Extra Tidy Bundle», «… Lote El Renacer», «… Paquete 2024». */
const PACK = /\sbundle$|\s(?:lote|paquete)\b/;

/**
 * ¿No es un juego sino un pack o contenido adicional? Muchos DLC no lo dicen en el título («Age of Empires IV: The Sultans Ascend»), y
 * adivinarlo por el «Juego: algo» ocultaría juegos de verdad («Hollow Knight: Silksong»): por eso la lista comprobada.
 */
export function isDealExtra(title: string): boolean {
  const t = normalizeTitle(title);
  return isAddOn(title) || PACK.test(t) || VERIFIED.has(t);
}
