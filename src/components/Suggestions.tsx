import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { Suggestion } from '../features/suggest';
import { useTheme, fonts, fontSize } from '../theme/tokens';
import { GRID_MAX_WIDTH, GRID_PADDING } from './useGrid';

/** Sugerencias bajo el buscador: búsquedas recientes y juegos conocidos. Pulsar una lanza la búsqueda. */
export function Suggestions({ items, onPick }: { items: Suggestion[]; onPick: (title: string) => void }) {
  const { colors } = useTheme();
  if (items.length === 0) return null;
  return (
    <View style={[s.wrap, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <View style={s.inner} accessibilityRole="list">
        {items.map((it) => (
          <Pressable
            key={it.title}
            onPress={() => onPick(it.title)}
            accessibilityRole="button"
            accessibilityLabel={`${it.kind === 'recent' ? 'Búsqueda reciente' : 'Sugerencia'}: ${it.title}`}
            style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.surfaceAlt }]}
          >
            <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, flex: 1 }} numberOfLines={1}>{it.title}</Text>
            {it.kind === 'recent' && <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>Reciente</Text>}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { borderBottomWidth: 1, zIndex: 9 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GRID_PADDING },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
