import { track } from '../services/track';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useSyncTick } from '../services/sync';
import { getAppStorage } from './storage';
import { APPEARANCE_KEY, DEFAULT_APPEARANCE, parseAppearance, type Appearance } from './appearanceCore';

/** Preferencias de apariencia en memoria (se cargan una vez); `useAppearance` repinta al cambiar. */
let current: Appearance = DEFAULT_APPEARANCE;
let loaded = false;
const listeners = new Set<() => void>();

function applyWebScale(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  (document.documentElement.style as CSSStyleDeclaration & { zoom: string }).zoom = current.textScale === 1 ? '' : String(current.textScale);
}

export function getAppearance(): Appearance {
  return current;
}

export function setAppearance(patch: Partial<Appearance>): void {
  track('appearance_change');
  current = parseAppearance({ ...current, ...patch });
  applyWebScale();
  listeners.forEach((f) => f());
  void Promise.resolve(getAppStorage().setItem(APPEARANCE_KEY, JSON.stringify(current))).catch(() => {});
}

export function loadAppearance(force = false): void {
  if (loaded && !force) return;
  loaded = true;
  Promise.resolve(getAppStorage().getItem(APPEARANCE_KEY))
    .then((raw) => {
      if (!raw) return;
      current = parseAppearance(raw);
      applyWebScale();
      listeners.forEach((f) => f());
    })
    .catch(() => {});
}

export function useAppearance(): Appearance {
  const [, tick] = useState(0);
  const syncTick = useSyncTick();
  useEffect(() => { if (syncTick > 0) loadAppearance(true); }, [syncTick]); // la cuenta trajo ajustes nuevos
  useEffect(() => {
    loadAppearance();
    const f = () => tick((n) => n + 1);
    listeners.add(f);
    return () => { listeners.delete(f); };
  }, []);
  return current;
}
