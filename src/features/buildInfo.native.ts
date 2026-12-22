import { madridDateTime } from '../lib/tz';
import * as Updates from 'expo-updates';

/** Qué JavaScript corre ahora: id corto y fecha de la actualización por aire (null = el que trae el APK/IPA, o desarrollo). */
export function updateInfo(): { id: string; date: string } | null {
  if (!Updates.isEnabled) return null;
  const id = Updates.updateId;
  if (!id || Updates.isEmbeddedLaunch) return { id: 'del instalador', date: '—' };
  const d = Updates.createdAt;
  return { id: id.slice(0, 8), date: d ? madridDateTime(d.getTime(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—' };
}
