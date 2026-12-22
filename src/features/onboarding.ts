import { track } from '../services/track';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { getAppStorage } from './storage';

export const ONBOARDED_KEY = 'onboarded.v1';

export const ONBOARDING_STEPS: { title: string; text: string }[] = [
  { title: 'Compara', text: 'Busca un juego y verás su precio en Steam, Epic, GOG, Xbox y PlayStation a la vez.' },
  { title: 'Guarda y avisa', text: 'Marca favoritos y pon un aviso de precio: te lo decimos al abrir la app.' },
  {
    title: 'Sin cuenta',
    text: Platform.OS === 'web'
      ? 'Todo se queda en tu dispositivo. En el móvil, «Añadir a pantalla de inicio» la instala.'
      : 'Todo se queda en tu dispositivo, sin cuentas ni registro.',
  },
];

const listeners = new Set<() => void>();

/** Vuelve a mostrar la bienvenida (la quita de «vista» y avisa a quien la esté escuchando). */
export function replayOnboarding(): void {
  Promise.resolve(getAppStorage().setItem(ONBOARDED_KEY, '0')).catch(() => {});
  listeners.forEach((l) => l());
}

/** Bienvenida de la primera visita: `show` es null mientras se lee el almacenamiento (no se pinta nada). */
export function useOnboarding() {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.resolve(getAppStorage().getItem(ONBOARDED_KEY))
      .then((v) => { if (alive) setSeen(v === '1'); })
      .catch(() => { if (alive) setSeen(true); });
    const again = () => setSeen(false);
    listeners.add(again);
    return () => { alive = false; listeners.delete(again); };
  }, []);
  const dismiss = useCallback(() => {
    track('onboarding_done');
    setSeen(true);
    Promise.resolve(getAppStorage().setItem(ONBOARDED_KEY, '1')).catch(() => {});
  }, []);
  return { show: seen === false, dismiss };
}

const guideListeners = new Set<(open: boolean) => void>();

/** Abre la guía de bienvenida a pantalla completa (Ajustes > «Ver la guía»). Ya no se abre sola en la primera visita. */
export function openGuide(): void {
  guideListeners.forEach((l) => l(true));
}

/** Estado de la guía a pantalla completa: solo se abre cuando alguien la pide, nunca bloquea la primera pantalla. */
export function useGuide() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    guideListeners.add(setOpen);
    return () => { guideListeners.delete(setOpen); };
  }, []);
  const close = useCallback(() => {
    track('onboarding_done');
    setOpen(false);
    Promise.resolve(getAppStorage().setItem(ONBOARDED_KEY, '1')).catch(() => {});
  }, []);
  return { open, close };
}
