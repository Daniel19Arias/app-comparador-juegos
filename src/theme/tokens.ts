import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  /** Amarillo señal: solo ahorro / mejor precio. */
  signal: string;
  onSignal: string;
  /** Cian (oscuro) o azul (claro): solo foco y enlaces. */
  focus: string;
  danger: string;
}

export const lightPalette: Palette = {
  bg: '#F3F4F7',
  surface: '#FFFFFF',
  surfaceAlt: '#E9ECF3',
  border: '#D8DDE9',
  text: '#12151F',
  textMuted: '#556078',
  signal: '#FFC531',
  onSignal: '#1A1400',
  focus: '#0B6BCB',
  danger: '#B3261E',
};

export const darkPalette: Palette = {
  bg: '#0F1422',
  surface: '#171D2E',
  surfaceAlt: '#1E2538',
  border: '#2A3350',
  text: '#E8ECF5',
  textMuted: '#98A3BD',
  signal: '#FFC531',
  onSignal: '#1A1400',
  focus: '#3CC8F0',
  danger: '#FF8A80',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
/** Radios por jerarquía: portada, placa de precio, filas/insignias. */
export const radius = { cover: 8, plate: 6, row: 4 } as const;

/** Esquina recortada (toque HUD): clip-path en web; en nativo queda esquina recta. */
export const cutCorner: object =
  Platform.OS === 'web'
    ? { clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%)' }
    : {};

/** Escala tipográfica. */
export const fontSize = { xs: 13, sm: 14, md: 16, lg: 20, price: 24, xl: 32, xxl: 40 } as const;

/** Chakra Petch (precios, ahorro, wordmark) y Figtree (resto): solo se cargan en web (public/index.html). */
export const fonts = {
  display: Platform.select({
    web: "'Chakra Petch', 'Segoe UI Semibold', system-ui, sans-serif",
    default: undefined,
  }),
  body: Platform.select({
    web: "'Figtree', system-ui, -apple-system, 'Segoe UI', sans-serif",
    default: undefined,
  }),
};

/** Anillo de foco visible (2px) para web; en nativo no aplica. */
export function focusRing(color: string, focused: boolean): object {
  return focused && Platform.OS === 'web'
    ? ({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: color, outlineOffset: 2 } as object)
    : {};
}

/**
 * ¿Debe mostrarse el anillo de foco? En web solo con teclado (:focus-visible), no al hacer clic;
 * en nativo y si el navegador no lo soporta, siempre.
 */
export function focusVisible(e: unknown): boolean {
  if (Platform.OS !== 'web') return true;
  try {
    const el = (e as { target?: { matches?: (s: string) => boolean } })?.target;
    return el?.matches ? el.matches(':focus-visible') : true;
  } catch {
    return true;
  }
}

export interface Theme {
  colors: Palette;
  spacing: typeof spacing;
  radius: typeof radius;
  isDark: boolean;
}

export function useTheme(): Theme {
  const isDark = useColorScheme() === 'dark';
  return { colors: isDark ? darkPalette : lightPalette, spacing, radius, isDark };
}

/** true si el usuario pidió reducir el movimiento en el sistema. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => alive && setReduced(v)).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduced;
}
