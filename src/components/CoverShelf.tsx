import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoverArt } from './CoverArt';
import { PressableScale } from './PressableScale';
import { useGrid } from './useGrid';
import { tapLight } from '../lib/haptics';
import { fonts, useDepth, useTheme } from '../theme/tokens';

export interface ShelfItem {
  key: string;
  title: string;
  uri?: string | null;
  price: string;
  /** Segunda línea: tienda o puesto en la lista. */
  meta: string;
  /** Etiqueta montada sobre la esquina de la portada, p. ej. «-80%». */
  tag?: string | null;
  label: string;
  onPress: () => void;
}

/** Estantería deslizable de portadas grandes: descuento en la esquina, título y precio debajo. */
export function CoverShelf({ items }: { items: ShelfItem[] }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const { inner } = useGrid();
  // Deja asomar la siguiente portada para que se note que se desliza.
  const width = Math.round(Math.min(264, inner * 0.72));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.row}>
      {items.map((it) => (
        <View key={it.key} style={{ width }}>
          <PressableScale onPress={() => { tapLight(); it.onPress(); }} accessibilityRole="link" accessibilityLabel={it.label} scaleTo={0.97}>
            <View style={[{ borderRadius: radius.plate }, depth.card]}>
              <View style={[s.cover, { borderRadius: radius.plate, backgroundColor: colors.surfaceAlt }]}>
                <CoverArt uri={it.uri} title={it.title} size="md" label={false} />
              </View>
            </View>
            {!!it.tag && (
              <View style={[s.tag, { backgroundColor: colors.signal }]}>
                <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: 13, fontWeight: '800' }}>{it.tag}</Text>
              </View>
            )}
            <View style={[s.info, !it.tag && { marginTop: 10 }]}>
              <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={1}>{it.title}</Text>
              <Text style={[s.price, { color: colors.text, fontFamily: fonts.display }]}>{it.price}</Text>
            </View>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: 12 }} numberOfLines={1}>{it.meta}</Text>
          </PressableScale>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bleed: { marginHorizontal: -16 },
  row: { paddingHorizontal: 16, paddingBottom: 8, gap: 14 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  tag: { alignSelf: 'flex-start', marginTop: -12, marginLeft: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  info: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 },
  title: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '600' },
  price: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
