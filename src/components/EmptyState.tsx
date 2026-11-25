import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions, type PressableStateCallbackType } from 'react-native';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';
import { useGrid } from './useGrid';
import { FavoritesGrid } from './FavoriteCard';
import { DealsSection } from './DealsSection';
import { FreeGamesSection } from './FreeGamesSection';
import type { FreeGame } from '../features/freeGames';
import type { Favorite } from '../features/favorites';
import type { Deal } from '../features/deals';
import type { StoreId } from '../stores/types';

export const SUGGESTED_SEARCHES = ['Elden Ring', 'Hades', 'The Witcher', 'FIFA'];
const COMPARED: StoreId[] = ['steam', 'epic', 'gog', 'xbox'];

type PressState = PressableStateCallbackType & { hovered?: boolean };

function Tile({ q, width, height, onPick }: { q: string; width: number; height: number; onPick: (q: string) => void }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      onPress={() => onPick(q)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={`Buscar ${q}`}
      style={(st: PressState) => [
        s.tile,
        {
          width,
          height,
          backgroundColor: colors.surfaceAlt,
          borderColor: st.hovered || st.pressed ? colors.focus : colors.border,
          borderRadius: radius.plate,
        },
        focusRing(colors.focus, focused),
      ]}
    >
      <Text style={[s.tileText, { color: colors.text, fontFamily: fonts.display }]}>{q}</Text>
    </Pressable>
  );
}

/** Estado vacío inicial: titular, favoritos guardados (si hay), sugerencias en baldosas y tiendas comparadas. */
export function EmptyState({
  onPick, favorites, onRemoveFavorite, onShowFavorites, deals = [], freeGames = [],
}: {
  onPick: (q: string) => void;
  favorites: Favorite[];
  onRemoveFavorite: (key: string) => void;
  onShowFavorites: () => void;
  /** Ofertas reales de Supabase; vacío = la sección no se muestra. */
  deals?: Deal[];
  /** Juegos gratis vigentes; vacío = la sección no se muestra. */
  freeGames?: FreeGame[];
}) {
  const { colors, radius } = useTheme();
  const { width, inner, cellWidth, numColumns } = useGrid();
  const [focused, setFocused] = useState(false);
  const { height } = useWindowDimensions();
  const wide = width >= 1024;
  const perRow = wide ? 4 : 2;
  const gap = wide ? 24 : 16;
  const tileWidth = wide ? cellWidth : Math.floor((inner - gap * (perRow - 1)) / perRow);
  const shown = favorites.slice(0, numColumns * 2);
  const label = [s.section, { color: colors.textMuted, fontFamily: fonts.body }];
  return (
    <View style={[s.wrap, wide && s.wrapWide, width >= 640 && { minHeight: Math.max(0, height - 150) }]}>
      <Text
        accessibilityRole="header"
        style={[s.headline, { color: colors.text, fontFamily: fonts.display, fontSize: wide ? fontSize.xxl : fontSize.xl, lineHeight: wide ? 48 : 40 }]}
      >
        {'Compara el precio\nde cualquier juego'}
      </Text>
      <Text style={[s.support, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Escribe un título arriba y mira dónde sale más barato.
      </Text>

      {shown.length > 0 && (
        <View style={s.block}>
          <View style={s.sectionRow}>
            <Text accessibilityRole="header" style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }]}>Tus favoritos</Text>
            {favorites.length > shown.length && (
              <Pressable
                onPress={onShowFavorites}
                onFocus={(e) => setFocused(focusVisible(e))}
                onBlur={() => setFocused(false)}
                accessibilityRole="link"
                accessibilityLabel={`Ver los ${favorites.length} favoritos`}
                style={[s.seeAll, { borderRadius: radius.row }, focusRing(colors.focus, focused)]}
              >
                <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Ver todos ({favorites.length})</Text>
              </Pressable>
            )}
          </View>
          <FavoritesGrid items={shown} onSearch={onPick} onRemove={onRemoveFavorite} />
        </View>
      )}

      <FreeGamesSection games={freeGames} />

      <DealsSection deals={deals} />

      <View style={s.block}>
        {(shown.length > 0 || deals.length > 0 || freeGames.length > 0) && <Text style={label}>Prueba con</Text>}
        <View style={[s.tiles, { gap }]}>
          {SUGGESTED_SEARCHES.map((q) => (
            <Tile key={q} q={q} width={tileWidth} height={shown.length > 0 || deals.length > 0 || freeGames.length > 0 ? 88 : wide ? 144 : 112} onPick={onPick} />
          ))}
        </View>
      </View>
      <View style={s.stores}>
        {COMPARED.map((id) => (
          <View key={id} style={s.store}>
            <View style={[s.dot, { backgroundColor: STORE_COLORS[id] }]} />
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>{STORE_NAMES[id]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Mensaje con botón opcional (sin resultados / error). */
export function StateMessage({
  text,
  detail,
  tone = 'muted',
  onRetry,
  actionLabel = 'Reintentar',
}: {
  text: string;
  detail?: string;
  tone?: 'muted' | 'danger';
  onRetry?: () => void;
  actionLabel?: string;
}) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.msgWrap} accessibilityLiveRegion="polite">
      <Text style={[s.msg, { color: tone === 'danger' ? colors.danger : colors.text, fontFamily: fonts.display }]}>{text}</Text>
      {detail && <Text style={[s.detail, { color: colors.textMuted, fontFamily: fonts.body }]}>{detail}</Text>}
      {onRetry && (
        <Pressable
          onPress={onRetry}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={[s.retry, { borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, focused)]}
        >
          <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingTop: 16, paddingBottom: 32, gap: 24, alignItems: 'flex-start', justifyContent: 'center' },
  wrapWide: { gap: 32, paddingBottom: 120 },
  block: { width: '100%', gap: 12 },
  section: { fontSize: fontSize.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  seeAll: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  headline: { fontWeight: '700' },
  support: { fontSize: fontSize.md, marginTop: -8 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { borderWidth: 1, padding: 16, justifyContent: 'flex-end' },
  tileText: { fontSize: fontSize.lg, fontWeight: '600' },
  stores: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  store: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  msgWrap: { paddingVertical: 32, gap: 8, alignItems: 'flex-start', maxWidth: 560 },
  msg: { fontSize: fontSize.lg, fontWeight: '600' },
  detail: { fontSize: fontSize.sm },
  retry: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1, marginTop: 8 },
});
