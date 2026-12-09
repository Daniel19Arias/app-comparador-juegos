import { Platform, Text } from 'react-native';
import { SymbolView, type SFSymbol } from 'expo-symbols';

/**
 * Icono del sistema (SF Symbols) en iPhone; en web o si no hay símbolo, un glifo de texto de respaldo.
 * SF Symbols es un módulo nativo: exige el .ipa 0.4.0.
 */
export function Icon({ symbol, glyph, size = 18, color, weight = 'semibold' }: { symbol: SFSymbol; glyph: string; size?: number; color: string; weight?: 'regular' | 'medium' | 'semibold' | 'bold' }) {
  if (Platform.OS === 'ios') {
    return <SymbolView name={symbol} size={size} tintColor={color} weight={weight} resizeMode="scaleAspectFit" style={{ width: size, height: size }} />;
  }
  return <Text style={{ color, fontSize: size, fontWeight: '700', lineHeight: size + 2 }}>{glyph}</Text>;
}
