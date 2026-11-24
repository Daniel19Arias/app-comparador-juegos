import { useEffect, useState } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  best: string;
  bestBg: string;
  danger: string;
  warn: string;
}

export const lightPalette: Palette = {
  bg: '#F6F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EDEFF6',
  border: '#DDE1EC',
  text: '#12151F',
  textMuted: '#566074',
  primary: '#5B4BFF',
  best: '#0A7A4B',
  bestBg: '#E3F6EC',
  danger: '#B3261E',
  warn: '#8A5A00',
};

export const darkPalette: Palette = {
  bg: '#0E1117',
  surface: '#171B24',
  surfaceAlt: '#1F2430',
  border: '#2A3040',
  text: '#EEF1F8',
  textMuted: '#9AA4B8',
  primary: '#8B7DFF',
  best: '#3DDC97',
  bestBg: '#10291F',
  danger: '#FF8A80',
  warn: '#FFC857',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 14 } as const;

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
