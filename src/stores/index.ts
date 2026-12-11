import type { StoreAdapter } from './types';
import { steam } from './steam';
import { epic } from './epic';
import { gog } from './gog';
import { playstation } from './playstation';
import { xbox } from './xbox';
import { nintendo } from './nintendo';
import { instantgaming } from './instantgaming';
import { g2a } from './g2a';

export const adapters: StoreAdapter[] = [steam, epic, gog, xbox, playstation, nintendo];
// Desactivadas (activar añadiéndolas arriba):
// - instantgaming, g2a: pendientes de decidir afiliación o scraping.
export const futureAdapters: StoreAdapter[] = [instantgaming, g2a];
