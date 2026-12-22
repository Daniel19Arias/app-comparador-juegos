import { Text } from 'react-native';
import type { SFSymbol } from 'expo-symbols';
import { ICON_FOR_SYMBOL, ICON_PATHS } from './iconPaths';

const STROKE = { regular: 1.75, medium: 1.9, semibold: 2, bold: 2.4 } as const;

/**
 * Web: iconos SVG en línea (`iconPaths.ts`), decorativos (el nombre accesible lo da el botón que los lleva).
 * SF Symbols vive en Icon.native.tsx: importar `expo-symbols` aquí metería en el bundle web su tabla de símbolos de Android
 * (~77 KB) sin usarla. Un símbolo sin dibujo cae al glifo de texto.
 */
export function Icon({ symbol, glyph, size = 18, color, weight = 'semibold' }: { symbol: SFSymbol; glyph: string; size?: number; color: string; weight?: 'regular' | 'medium' | 'semibold' | 'bold' }) {
  const icon = ICON_FOR_SYMBOL[symbol as string];
  if (!icon) return <Text aria-hidden style={{ color, fontSize: size, fontWeight: '700', lineHeight: size + 2 }}>{glyph}</Text>;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={icon.fill ? color : 'none'}
      stroke={color}
      strokeWidth={STROKE[weight]}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <path d={ICON_PATHS[icon.name]} />
    </svg>
  );
}
