import { Text } from 'react-native';
import type { SFSymbol } from 'expo-symbols';

/**
 * Web: solo el glifo de texto de respaldo. SF Symbols vive en Icon.native.tsx; importar `expo-symbols` aquí
 * metería en el bundle web su tabla de símbolos de Android (~77 KB) sin usarla.
 */
export function Icon({ glyph, size = 18, color }: { symbol: SFSymbol; glyph: string; size?: number; color: string; weight?: 'regular' | 'medium' | 'semibold' | 'bold' }) {
  return <Text style={{ color, fontSize: size, fontWeight: '700', lineHeight: size + 2 }}>{glyph}</Text>;
}
