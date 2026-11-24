import { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, type PressableStateCallbackType } from 'react-native';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { useGrid } from './useGrid';
import { FavoriteButton } from './FavoriteButton';
import type { Favorite } from '../features/favorites';

type PressState = PressableStateCallbackType & { hovered?: boolean };

/** Tarjeta ligera de un favorito guardado: portada, título y acción para buscar precios. */
export function FavoriteCard({ fav, onSearch, onRemove }: { fav: Favorite; onSearch: (title: string) => void; onRemove: (key: string) => void }) {
  const { colors, radius } = useTheme();
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const showImage = !!fav.imageUrl && !failed;
  return (
    <View>
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        {showImage ? (
          <Image source={{ uri: fav.imageUrl }} style={s.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[s.fill, s.center]}>
            <Text style={[s.initial, { color: colors.textMuted, fontFamily: fonts.display }]}>{fav.title.trim().charAt(0).toUpperCase() || '?'}</Text>
          </View>
        )}
      </View>
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>
        {fav.title}
      </Text>
      <View style={s.actions}>
        <Pressable
          onPress={() => onSearch(fav.title)}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="button"
          accessibilityLabel={`Buscar precios de ${fav.title}`}
          style={(st: PressState) => [
            s.search,
            { borderRadius: radius.row, borderColor: st.hovered || st.pressed ? colors.focus : colors.border },
            focusRing(colors.focus, focused),
          ]}
        >
          <Text style={[s.searchText, { color: colors.focus, fontFamily: fonts.body }]} numberOfLines={1}>Buscar precios</Text>
        </Pressable>
        <FavoriteButton active onPress={() => onRemove(fav.key)} />
      </View>
    </View>
  );
}

/** Rejilla de favoritos con las mismas columnas que los resultados. */
export function FavoritesGrid({ items, onSearch, onRemove }: { items: Favorite[]; onSearch: (title: string) => void; onRemove: (key: string) => void }) {
  const { cellWidth, gap } = useGrid();
  return (
    <View style={[s.grid, { gap }]}>
      {items.map((f) => (
        <View key={f.key} style={{ width: cellWidth }}>
          <FavoriteCard fav={f} onSearch={onSearch} onRemove={onRemove} />
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: fontSize.xl, fontWeight: '700' },
  title: { fontSize: fontSize.md, fontWeight: '600', lineHeight: 22, height: 44, marginTop: 8, paddingHorizontal: 4 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  search: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderWidth: 1, paddingHorizontal: 8 },
  searchText: { fontSize: fontSize.sm, fontWeight: '600' },
});
