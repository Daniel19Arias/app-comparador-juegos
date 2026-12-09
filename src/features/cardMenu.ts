import { ActionSheetIOS, Linking, Platform, Share } from 'react-native';
import type { GameResult } from '../services/grouping';
import { formatMoney } from './money';
import { gameUrl, shareText } from './share';
import { STORE_NAMES } from '../theme/stores';
import { tapLight } from '../lib/haptics';

/**
 * Menú nativo de iOS al mantener pulsada una tarjeta (hoja de acciones del sistema).
 * No hace nada fuera de iOS nativo (en web no existe `ActionSheetIOS`).
 */
export function openCardMenu(opts: { game: GameResult; favorite: boolean; onToggleFavorite: () => void; onOpenDetail: () => void }): void {
  if (Platform.OS !== 'ios') return;
  const { game, favorite, onToggleFavorite, onOpenDetail } = opts;
  const best = game.best;
  const store = best ? STORE_NAMES[best.store] : null;
  const price = best && best.price != null ? formatMoney(best.price, best.currency) : null;
  const items: { label: string; run: () => void }[] = [];
  if (best) items.push({ label: price ? `Comprar en ${store} · ${price}` : `Abrir ${store}`, run: () => { void Linking.openURL(best.url); } });
  items.push({ label: 'Ver historial de precios', run: onOpenDetail });
  items.push({ label: favorite ? 'Quitar de favoritos' : 'Añadir a favoritos', run: onToggleFavorite });
  items.push({ label: 'Compartir', run: () => { void Share.share({ message: `${shareText(game.title, price, store)}\n${gameUrl(game.key)}` }); } });
  tapLight();
  ActionSheetIOS.showActionSheetWithOptions(
    { title: game.title, options: [...items.map((i) => i.label), 'Cancelar'], cancelButtonIndex: items.length },
    (i) => { if (i < items.length) items[i].run(); },
  );
}
