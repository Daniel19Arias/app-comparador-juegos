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
  /** Tinta (claro) o blanco (oscuro): foco y enlaces (los enlaces van subrayados). */
  focus: string;
  danger: string;
}

export const lightPalette: Palette = {
  bg: '#F2F2F0',
  surface: '#FFFFFF',
  surfaceAlt: '#E6E6E3',
  border: '#D3D3CF',
  text: '#141414',
  textMuted: '#5A5A58',
  signal: '#FFC531',
  onSignal: '#1A1400',
  focus: '#141414',
  danger: '#B3261E',
};

export const darkPalette: Palette = {
  bg: '#111111',
  surface: '#1A1A1A',
  surfaceAlt: '#242424',
  border: '#343434',
  text: '#EDEDED',
  textMuted: '#9C9C9C',
  signal: '#FFC531',
  onSignal: '#1A1400',
  focus: '#EDEDED',
  danger: '#FF8A80',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
/** Radios por jerarquía: portada, placa de precio, filas/insignias. */
export const radius = { cover: 2, plate: 2, row: 2 } as const;

/** Antes recortaba una esquina (toque HUD); se quitó por ser decoración. Se conserva para no tocar a los llamadores. */
export const cutCorner: object = {};

/** Escala tipográfica. */
export const fontSize = { xs: 13, sm: 14, md: 16, lg: 20, price: 24, xl: 32, xxl: 40 } as const;

/** Archivo (una sola familia; títulos y precios en 800): se sirve desde /fonts (autoalojada, sin Google Fonts; @font-face en public/index.html). */
export const fonts = {
  display: Platform.select({
    web: "'Archivo', system-ui, -apple-system, 'Segoe UI', sans-serif",
    default: undefined,
  }),
  body: Platform.select({
    web: "'Archivo', system-ui, -apple-system, 'Segoe UI', sans-serif",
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
