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
  /** Fondo de botones y opciones elegidas, siempre con texto blanco encima. En las apps es el mismo color que `focus`. */
  accentFill: string;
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
  accentFill: '#141414',
  danger: '#B3261E',
};

/** iOS claro: fondos agrupados del sistema (systemGroupedBackground) y azul del sistema. */
export const appleLight: Palette = {
  bg: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceAlt: '#E5E5EA',
  border: '#D1D1D6',
  text: '#000000',
  textMuted: '#636366',
  signal: '#FFCC00',
  onSignal: '#1C1500',
  focus: '#4B40D6',
  accentFill: '#4B40D6',
  danger: '#D70015',
};

/** iOS oscuro: negro puro de OLED, tarjetas #1C1C1E y azul del sistema. */
export const appleDark: Palette = {
  bg: '#000000',
  surface: '#1C1C1E',
  surfaceAlt: '#2C2C2E',
  border: '#38383A',
  text: '#FFFFFF',
  textMuted: '#98989F',
  signal: '#FFD60A',
  onSignal: '#1C1500',
  focus: '#6C63FF',
  accentFill: '#6C63FF',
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
  focus: '#4B40D6',
  accentFill: '#4B40D6',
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
  focus: '#6C63FF',
  accentFill: '#6C63FF',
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
  accentFill: '#EDEDED',
  danger: '#FF8A80',
};

/**
 * Estilo de la interfaz: iOS o Android (apps nativas, o su vista previa en web con `?ios=1` / `?android=1`), «web» (la web que ve
 * todo el mundo, EXPO_PUBLIC_WEB_APP_STYLE=1; `?web=1` la fuerza en las pruebas) o null (la «estantería» antigua, `?classic=1`).
 * Lo pedido por la dirección se recuerda en `sessionStorage`; pedir uno quita el otro.
 */
type UiStyle = 'ios' | 'android' | 'web' | null;
function detectStyle(): UiStyle {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  const base: UiStyle = Platform.OS === 'web' && process.env.EXPO_PUBLIC_WEB_APP_STYLE === '1' ? 'web' : null;
  if (Platform.OS !== 'web' || typeof window === 'undefined') return base;
  try {
    const q = new URLSearchParams(window.location.search);
    const asked = ['ios', 'android', 'classic', 'web'].find((x) => q.has(x));
    if (asked) window.sessionStorage.setItem('theme.platform', asked);
    const v = window.sessionStorage.getItem('theme.platform');
    if (v === 'ios' || v === 'android' || v === 'web') return v;
    return v === 'classic' ? null : base;
  } catch {
    return base; // sin sessionStorage (cookies bloqueadas) se ve el estilo normal
  }
}
const STYLE = detectStyle();
/**
 * La web que ve todo el mundo: cabecera, pie, rejillas y páginas propias en `src/web/`. No incluye las vistas previas de las apps
 * (`?ios=1`, `?android=1`) ni la «estantería» (`?classic=1`). Lo que sea solo de la web va tras esta constante.
 */
export const WEB_APP = STYLE === 'web';
/** Estilo iOS (colores del sistema, vidrio, SF Symbols). La web usa la misma paleta. */
export const IOS = STYLE === 'ios' || WEB_APP;
/** Estilo Android (Material 3: barra de navegación, ondas al tocar, iconos Material). */
export const ANDROID = STYLE === 'android';
/** Interfaz «de app» (listas con miniatura, tarjetas redondeadas): iOS, Android o la web actual. La «estantería» no. */
export const APPLE = IOS || ANDROID;

/**
 * En la web, el índigo de los enlaces sobre fondo oscuro se aclara (el de la app se queda en 3,9:1, por debajo del mínimo legible de
 * 4,5:1) y el de los botones se oscurece un poco para que el texto blanco se lea (5,6:1).
 */
export const WEB_DARK_ACCENT = { focus: '#9D97FF', accentFill: '#5A50E8' };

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
  // Sobre los tonos claros del modo oscuro el texto blanco no se lee: en la web, los botones usan el tono de día.
  const fill = accent && WEB_APP ? accentColor(ap.accent, false) ?? accent : accent;
  const colors = accent ? { ...base, focus: accent, accentFill: fill ?? accent } : WEB_APP && isDark ? { ...base, ...WEB_DARK_ACCENT } : base;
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
