import type { StoreAdapter } from './types';
import { steam } from './steam';
import { epic } from './epic';
import { gog } from './gog';
import { playstation } from './playstation';
import { xbox } from './xbox';
import { instantgaming } from './instantgaming';
import { g2a } from './g2a';

export const adapters: StoreAdapter[] = [steam, epic, gog, playstation, xbox];
// Futuras: instantgaming, g2a (activar añadiéndolas arriba)
export const futureAdapters: StoreAdapter[] = [instantgaming, g2a];
