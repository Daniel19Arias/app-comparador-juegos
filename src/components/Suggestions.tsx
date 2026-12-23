import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { Suggestion } from '../features/suggest';
import { useTheme, fonts, fontSize, APPLE } from '../theme/tokens';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { GRID_MAX_WIDTH, GRID_PADDING } from './useGrid';

/** Sugerencias bajo el buscador: búsquedas recientes y juegos conocidos. Pulsar una lanza la búsqueda. */
export function Suggestions({ items, onPick, heading, onClear }: { items: Suggestion[]; onPick: (title: string) => void; heading?: string; onClear?: () => void }) {
  const { colors } = useTheme();
  if (items.length === 0) return null;
  return (
    <Wrap style={[s.wrap, { backgroundColor: APPLE ? 'transparent' : colors.surface, borderBottomColor: colors.border }]}>
      <View style={s.inner} accessibilityRole="list">
        {!!heading && (
          <View style={s.head}>
            <Text accessibilityRole="header" style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '700' }}>{heading}</Text>
            {onClear && (
              <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Borrar búsquedas recientes">
                <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '700' }}>Borrar</Text>
              </Pressable>
            )}
          </View>
        )}
        {items.map((it) => (
          <Pressable
            key={it.title}
            onPress={() => onPick(it.title)}
            accessibilityRole="button"
            accessibilityLabel={`${it.kind === 'recent' ? 'Búsqueda reciente' : 'Sugerencia'}: ${it.title}`}
            style={({ pressed }) => [s.row, pressed && { backgroundColor: colors.surfaceAlt }]}
          >
            {APPLE && <Icon symbol={it.kind === 'recent' ? 'clock.arrow.circlepath' : 'magnifyingglass'} glyph={it.kind === 'recent' ? '↺' : '⌕'} size={15} color={colors.textMuted} />}
            <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, flex: 1 }} numberOfLines={1}>{it.title}</Text>
            {!APPLE && it.kind === 'recent' && <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>Reciente</Text>}
          </Pressable>
        ))}
      </View>
    </Wrap>
  );
}

/** Panel de sugerencias: vidrio en el estilo Apple, superficie sólida en el resto. */
function Wrap({ style, children }: { style: object; children: React.ReactNode }) {
  return APPLE ? <Glass solid style={[style, { borderBottomWidth: StyleSheet.hairlineWidth }]} intensity={100}>{children}</Glass> : <View style={style}>{children}</View>;
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, paddingBottom: 2 },
  wrap: { borderBottomWidth: 1, zIndex: 9 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GRID_PADDING },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
