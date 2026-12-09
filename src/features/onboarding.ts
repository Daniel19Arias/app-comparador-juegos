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

/** Bienvenida de la primera visita: `show` es null mientras se lee el almacenamiento (no se pinta nada). */
export function useOnboarding() {
  const [seen, setSeen] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.resolve(getAppStorage().getItem(ONBOARDED_KEY))
      .then((v) => { if (alive) setSeen(v === '1'); })
      .catch(() => { if (alive) setSeen(true); });
    return () => { alive = false; };
  }, []);
  const dismiss = useCallback(() => {
    setSeen(true);
    Promise.resolve(getAppStorage().setItem(ONBOARDED_KEY, '1')).catch(() => {});
  }, []);
  return { show: seen === false, dismiss };
}
