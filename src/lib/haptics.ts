import * as Haptics from 'expo-haptics';
import { APPLE } from '../theme/tokens';

/** Vibración suave de selección (cambiar de pestaña). Solo en el estilo Apple; nunca lanza. */
export function tapSelection(): void {
  if (!APPLE) return;
  Haptics.selectionAsync().catch(() => {});
}

/** Toque ligero (marcar un favorito, pulsar un botón importante). Solo en el estilo Apple; nunca lanza. */
export function tapLight(): void {
  if (!APPLE) return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Confirmación de acción lograda (guardar un aviso). Solo en el estilo Apple; nunca lanza. */
export function tapSuccess(): void {
  if (!APPLE) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}
