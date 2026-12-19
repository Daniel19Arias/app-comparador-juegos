import { useEffect, useState } from 'react';
import { useAppearance } from '../features/appearance';
import { accentColor } from '../features/appearanceCore';
import { AccessibilityInfo, Platform, StyleSheet, useColorScheme } from 'react-native';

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

/** iOS claro: fondos agrupados del sistema (systemGroupedBackground) y azul del sistema. */
const appleLight: Palette = {
  bg: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceAlt: '#E5E5EA',
  border: '#D1D1D6',
  text: '#000000',
  textMuted: '#636366',
  signal: '#FFCC00',
  onSignal: '#1C1500',
  focus: '#0062CC',
  danger: '#D70015',
};

/** iOS oscuro: negro puro de OLED, tarjetas #1C1C1E y azul del sistema. */
const appleDark: Palette = {
  bg: '#000000',
  surface: '#1C1C1E',
  surfaceAlt: '#2C2C2E',
  border: '#38383A',
  text: '#FFFFFF',
  textMuted: '#98989F',
  signal: '#FFD60A',
  onSignal: '#1C1500',
  focus: '#0A84FF',
  danger: '#FF453A',
};

/** Android claro: Material 3 (fondo y contenedores tonales azulados, azul primario de Google). */
const androidLight: Palette = {
  bg: '#F8F9FF',
  surface: '#EEF1F9',
  surfaceAlt: '#DDE3F0',
  border: '#C4C8D2',
  text: '#191C20',
  textMuted: '#44474F',
  signal: '#FFC531',
  onSignal: '#241A00',
  focus: '#0B57D0',
  danger: '#B3261E',
};

/** Android oscuro: Material 3 (gris azulado, primario azul legible con texto blanco encima). */
const androidDark: Palette = {
  bg: '#111318',
  surface: '#1D2024',
  surfaceAlt: '#2E3138',
  border: '#43474F',
  text: '#E2E2E9',
  textMuted: '#C3C6CF',
  signal: '#FFC531',
  onSignal: '#241A00',
  focus: '#4285F4',
  danger: '#F2B8B5',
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

/**
 * Plataforma de la interfaz «de app»: iOS nativo (o web con `?ios=1`) y Android nativo (o web con `?android=1`).
 * La elegida en la web se recuerda en `sessionStorage`; pedir una quita la otra.
 */
function detectPlatform(): 'ios' | 'android' | null {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.has('ios')) { window.sessionStorage.setItem('theme.platform', 'ios'); }
    else if (q.has('android')) { window.sessionStorage.setItem('theme.platform', 'android'); }
    else if (q.has('classic')) { window.sessionStorage.setItem('theme.platform', 'classic'); }
    const v = window.sessionStorage.getItem('theme.platform');
    if (v === 'ios' || v === 'android') return v;
    if (v === 'classic') return null;
    // Por defecto la web puede usar el estilo de app (EXPO_PUBLIC_WEB_APP_STYLE=1); `?classic=1` vuelve a la «estantería».
    return process.env.EXPO_PUBLIC_WEB_APP_STYLE === '1' ? 'ios' : null;
  } catch {
    return null;
  }
}
const PLATFORM = detectPlatform();
/** Estilo iOS (colores del sistema, vidrio, SF Symbols). */
export const IOS = PLATFORM === 'ios';
/** Estilo Android (Material 3: barra de navegación, ondas al tocar, iconos Material). */
export const ANDROID = PLATFORM === 'android';
/** Interfaz «de app» (listas con miniatura, pestañas inferiores, tarjetas): iOS o Android. La web normal conserva «estantería». */
export const APPLE = IOS || ANDROID;

/** Los enlaces de iOS no se subrayan: van en el azul del sistema. */
export const UNDERLINE: 'none' | 'underline' = APPLE ? 'none' : 'underline';

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
/** Radios por jerarquía: portada, placa de precio, filas/insignias. */
export const radius = ANDROID ? { cover: 16, plate: 16, row: 12 } : IOS ? { cover: 14, plate: 12, row: 10 } : { cover: 2, plate: 2, row: 2 } as const;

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
  const system = useColorScheme() === 'dark';
  const ap = useAppearance();
  const isDark = ap.scheme === 'system' ? system : ap.scheme === 'dark';
  const base = ANDROID ? (isDark ? androidDark : androidLight) : IOS ? (isDark ? appleDark : appleLight) : isDark ? darkPalette : lightPalette;
  const accent = accentColor(ap.accent, isDark);
  const colors = accent ? { ...base, focus: accent } : base;
  return { colors, spacing, radius, isDark };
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

/** Relieve del estilo Apple (sombras suaves y borde de luz). Fuera de Apple devuelve objetos vacíos. */
export function useDepth() {
  const { isDark } = useTheme();
  if (ANDROID) return { card: { elevation: 1 }, soft: { elevation: 0 }, glow: (_c: string) => ({}), hairline: {} };
  if (!IOS) return { card: {}, soft: {}, glow: (_c: string) => ({}), hairline: {} };
  const edge = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.05)';
  return {
    /** Tarjeta elevada: sombra grande y difusa + borde de luz. Sin overflow:hidden en el mismo View (iOS lo recorta). */
    card: { shadowColor: '#000', shadowOpacity: isDark ? 0.55 : 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, borderWidth: StyleSheet.hairlineWidth, borderColor: edge },
    soft: { shadowColor: '#000', shadowOpacity: isDark ? 0.4 : 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
    glow: (color: string) => ({ shadowColor: color, shadowOpacity: 0.55, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } }),
    hairline: { borderWidth: StyleSheet.hairlineWidth, borderColor: edge },
  };
}
