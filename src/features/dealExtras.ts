import { isAddOn, normalizeTitle } from '../services/grouping';
import type { Deal } from './deals';

/** Lotes de una tienda: «… Extra Tidy Bundle», «… Lote El Renacer», «… Paquete 2024». */
const PACK = /\sbundle$|\s(?:lote|paquete)\b/;

/**
 * ¿No es un juego sino un pack o contenido adicional? Muchos DLC no lo dicen en el título («Age of Empires IV: The Sultans Ascend»), y
 * adivinarlo por el «Juego: algo» ocultaría juegos de verdad («Hollow Knight: Silksong»): por eso manda lo que dice Steam (`extra`).
 */
export const isDealExtra = (d: Pick<Deal, 'title' | 'extra'>): boolean => !!d.extra || isAddOn(d.title) || PACK.test(normalizeTitle(d.title));
