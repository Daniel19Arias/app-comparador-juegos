import type { StoreAdapter } from './types';
import { steam } from './steam';
import { epic } from './epic';
import { gog } from './gog';
import { playstation } from './playstation';
import { xbox } from './xbox';
import { instantgaming } from './instantgaming';
import { g2a } from './g2a';

export const adapters: StoreAdapter[] = [steam, epic, gog, xbox];
// Desactivadas (activar añadiéndolas arriba):
// - playstation: la página de búsqueda de Sony carga los resultados con JavaScript y el HTML llega
//   vacío (verificado con logs reales); hace falta otra fuente (agregador con clave o su GraphQL).
// - instantgaming, g2a: pendientes de decidir afiliación o scraping.
export const futureAdapters: StoreAdapter[] = [playstation, instantgaming, g2a];
