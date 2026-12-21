import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { SFSymbol } from 'expo-symbols';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { tapLight } from '../lib/haptics';
import { fonts, useDepth, useTheme } from '../theme/tokens';

/** Accesos rápidos del inicio (interfaz de app): cuatro mosaicos con icono de color hacia las pantallas principales. */
export function QuickLinks() {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const router = useRouter();
  const items = [
    { label: 'Ofertas', symbol: 'tag.fill' as SFSymbol, glyph: '%', color: '#FF9F0A', go: () => router.push('/ofertas') },
    { label: 'Novedades', symbol: 'sparkles' as SFSymbol, glyph: '✦', color: '#BF5AF2', go: () => router.push('/novedades') },
    { label: 'Favoritos', symbol: 'star.fill' as SFSymbol, glyph: '★', color: '#6C63FF', go: () => router.navigate({ pathname: '/', params: { fav: '1' } }) },
    { label: 'Ajustes', symbol: 'slider.horizontal.3' as SFSymbol, glyph: '⚙', color: '#8E8E93', go: () => router.push('/ajustes') },
  ];
  return (
    <View style={s.row} accessibilityRole="menu">
      {items.map((it) => (
        <View key={it.label} style={s.cell}>
        <PressableScale onPress={() => { tapLight(); it.go(); }} accessibilityRole="link" accessibilityLabel={it.label} scaleTo={0.94}
          style={[s.tile, { backgroundColor: colors.surface, borderRadius: radius.plate }, depth.soft]}>
          <View style={[s.icon, { backgroundColor: it.color }]}>
            <Icon symbol={it.symbol} glyph={it.glyph} size={18} color="#FFFFFF" />
          </View>
          <Text style={[s.label, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={1}>{it.label}</Text>
        </PressableScale>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 4 },
  cell: { flex: 1 },
  tile: { width: '100%', minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10 },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontWeight: '700' },
});
