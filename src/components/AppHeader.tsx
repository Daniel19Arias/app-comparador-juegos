import { useState } from 'react';
import { View, Text, Pressable, Linking, Modal, StyleSheet, useWindowDimensions } from 'react-native';
import { FavoriteButton } from './FavoriteButton';
import { LinearGradient } from 'expo-linear-gradient';
import { CoverArt, swatchFor } from './CoverArt';
import { discountPercent } from '../features/filters';
import { gapToNext } from '../features/gap';
import { formatMoney } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import { tapLight } from '../lib/haptics';
import type { GameResult } from '../services/grouping';
import { fonts, useTheme } from '../theme/tokens';

/** Cabecera de la ficha en iPhone, como la de una app en la App Store: miniatura, título, precio y «Comprar». */
export function AppHeader({ game, historicLow = false, favorite = false, onToggleFavorite }: { game: GameResult; historicLow?: boolean; favorite?: boolean; onToggleFavorite?: () => void }) {
  const { colors, isDark } = useTheme();
  const [zoom, setZoom] = useState(false);
  const { width } = useWindowDimensions();
  const best = game.best;
  const priced = !!best && best.price != null;
  const saving = discountPercent(game);
  const store = best ? STORE_NAMES[best.store] : '';
  const gap = gapToNext(game);
  return (
    <View style={s.wrap}>
      <LinearGradient pointerEvents="none" colors={[`${swatchFor(game.title)}${isDark ? 'CC' : '55'}`, `${swatchFor(game.title)}00`]} style={s.tint} />
      <View style={s.top}>
        <Pressable
          onPress={() => { tapLight(); setZoom(true); }}
          accessibilityRole="button"
          accessibilityLabel="Ver la imagen más grande"
          style={[s.thumb, { backgroundColor: colors.surfaceAlt }, historicLow && { borderWidth: 2, borderColor: colors.signal }]}
        >
          <CoverArt uri={game.imageUrl} title={game.title} size="sm" />
        </Pressable>
        <View style={s.info}>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]} numberOfLines={3}>{game.title}</Text>
          {onToggleFavorite && (
            <View style={[s.fav, { backgroundColor: favorite ? colors.accentFill : colors.surfaceAlt }]}>
              <FavoriteButton active={favorite} onPress={onToggleFavorite} notch={favorite ? colors.accentFill : colors.surfaceAlt} />
              <Text style={{ color: favorite ? '#FFFFFF' : colors.text, fontFamily: fonts.body, fontSize: 14, fontWeight: '700' }}>{favorite ? 'En favoritos' : 'Favorito'}</Text>
            </View>
          )}
          {best && <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body }]}>{priced ? `Mejor precio en ${store}` : `En ${store}`}</Text>}
          {gap && <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body }]}>{formatMoney(gap.amount, gap.currency)} menos que en {STORE_NAMES[gap.store as keyof typeof STORE_NAMES]}</Text>}
        </View>
      </View>
      {best && priced && (
        <View style={s.buyRow}>
          <View style={s.priceCol} accessible accessibilityLabel={`Mejor precio ${formatMoney(best.price as number, best.currency)} en ${store}${saving ? `, ${saving} % menos` : ''}`}>
            <View style={s.priceLine}>
              <Text style={[s.price, { color: colors.text, fontFamily: fonts.display }]}>{formatMoney(best.price as number, best.currency)}</Text>
              {saving != null && (
                <View style={[s.badge, { backgroundColor: colors.signal }]}>
                  <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: 12, fontWeight: '800' }}>-{saving}{'\u00A0'}%</Text>
                </View>
              )}
            </View>
            {best.regularPrice != null && best.regularPrice > (best.price as number) && (
              <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body, textDecorationLine: 'line-through' }]}>{formatMoney(best.regularPrice, best.currency)}</Text>
            )}
          </View>
          <Pressable
            onPress={() => { tapLight(); Linking.openURL(best.url); }}
            accessibilityRole="link"
            accessibilityLabel={`Ir a ${store} y comprar por ${formatMoney(best.price as number, best.currency)}`}
            style={({ pressed }) => [s.buy, { backgroundColor: colors.accentFill }, pressed && { opacity: 0.7 }]}
          >
            <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: 16, fontWeight: '800' }}>Comprar en {store}</Text>
          </Pressable>
        </View>
      )}
      <Modal visible={zoom} transparent animationType="fade" onRequestClose={() => setZoom(false)}>
        <Pressable style={s.backdrop} onPress={() => setZoom(false)} accessibilityRole="button" accessibilityLabel="Cerrar imagen">
          <View style={{ width: width - 24, height: Math.round((width - 24) * 0.47), borderRadius: 14, overflow: 'hidden' }}>
            <CoverArt uri={game.imageUrl} title={game.title} size="lg" />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  fav: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderRadius: 22, paddingRight: 14, marginTop: 6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.88)', alignItems: 'center', justifyContent: 'center' },
  wrap: { gap: 16, marginTop: 4 },
  tint: { position: 'absolute', left: -16, right: -16, top: -40, height: 220 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 132, height: 62, borderRadius: 14, overflow: 'hidden' },
  info: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 24, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5 },
  sub: { fontSize: 14, lineHeight: 18 },
  buyRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  priceCol: { flexShrink: 1 },
  priceLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  buy: { minHeight: 44, minWidth: 116, paddingHorizontal: 24, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
