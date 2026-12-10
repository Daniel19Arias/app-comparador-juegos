import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SectionHeader } from './SectionHeader';
import { tapSelection } from '../lib/haptics';
import { fonts, fontSize, useTheme } from '../theme/tokens';

/** Sugerencias editoriales cuando aún no hay búsquedas recientes. */
export const POPULAR = ['Elden Ring', 'Hades', 'Baldur\'s Gate 3', 'Cyberpunk 2077', 'Stardew Valley', 'Hollow Knight'];

/** Atajos de búsqueda bajo el buscador (iPhone): tus búsquedas recientes o, si no hay, juegos populares. */
export function SearchIdeas({ recent, onPick }: { recent: string[]; onPick: (q: string) => void }) {
  const { colors } = useTheme();
  const items = (recent.length ? recent : POPULAR).slice(0, 6);
  return (
    <View style={s.block}>
      <SectionHeader title={recent.length ? 'Búsquedas recientes' : 'Prueba a buscar'} />
      <View style={s.chips}>
        {items.map((q) => (
          <Pressable
            key={q}
            onPress={() => { tapSelection(); onPick(q); }}
            accessibilityRole="button"
            accessibilityLabel={`Buscar ${q}`}
            style={({ pressed }) => [s.chip, { backgroundColor: colors.surface }, pressed && { opacity: 0.6 }]}
          >
            <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{q}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center' },
});
