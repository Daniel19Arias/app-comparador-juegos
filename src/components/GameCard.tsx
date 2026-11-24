import { useState } from 'react';
import { View, Text, Pressable, Image, StyleSheet, Linking, Platform, type PressableStateCallbackType } from 'react-native';
import type { GameResult } from '../services/compare';
import type { Offer } from '../stores/types';
import { useTheme, fonts, fontSize, focusRing, cutCorner } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';
import { useGrid } from './useGrid';
import { FavoriteButton } from './FavoriteButton';
import { savingsPercent } from '../features/filters';

export { STORE_NAMES, savingsPercent };

type PressState = PressableStateCallbackType & { hovered?: boolean };

function formatPrice(o: Offer): string {
  if (o.price == null) return 'No disponible';
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: o.currency }).format(o.price);
  } catch {
    return `${o.price.toFixed(2)} ${o.currency}`;
  }
}

const spokenPrice = (o: Offer) => {
  if (o.price == null) return 'precio no disponible';
  const n = o.price.toFixed(2).replace('.', ',');
  return o.currency === 'EUR' ? `${n} euros` : `${n} ${o.currency}`;
};

// Scrim funcional: oscurece la parte baja de la portada para que placa y chip se lean sobre cualquier imagen.
const scrimStyle: object =
  Platform.OS === 'web'
    ? { backgroundImage: 'linear-gradient(to top, rgba(8,11,20,0.82), rgba(8,11,20,0))' }
    : { backgroundColor: 'rgba(8,11,20,0.45)' };

function Cover({ game, best, saving, narrow }: { game: GameResult; best: Offer | null; saving: number | null; narrow: boolean }) {
  const { colors, radius } = useTheme();
  const [failed, setFailed] = useState(false);
  const showImage = !!game.imageUrl && !failed;
  return (
    <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
      {showImage ? (
        <Image
          source={{ uri: game.imageUrl }}
          style={s.fill}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View style={[s.fill, s.center]}>
          <Text style={[s.initial, { color: colors.textMuted, fontFamily: fonts.display }]}>
            {game.title.trim().charAt(0).toUpperCase() || '?'}
          </Text>
        </View>
      )}
      {best && <View pointerEvents="none" style={[s.scrim, scrimStyle]} />}
      {saving != null && (
        <View style={[s.saving, cutCorner, { backgroundColor: colors.signal }]}>
          <Text style={[s.savingText, { color: colors.onSignal, fontFamily: fonts.display }]}>-{saving}%</Text>
        </View>
      )}
      {best && (
        <>
          <View style={[s.plate, cutCorner, { backgroundColor: colors.signal }]}>
            <Text style={[s.plateText, narrow && s.plateNarrow, { color: colors.onSignal, fontFamily: fonts.display }]}>{formatPrice(best)}</Text>
          </View>
          <View style={[s.storeChip, narrow && s.chipTop]}>
            <Text style={[s.storeChipText, { fontFamily: fonts.body }]}>{STORE_NAMES[best.store]}</Text>
          </View>
        </>
      )}
    </View>
  );
}

function OtherOffer({ offer }: { offer: Offer }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const hasPrice = offer.price != null;
  const layout = s.otherFull;
  const inner = (
    <>
      <View style={s.otherName}>
        <View style={[s.dot, { backgroundColor: STORE_COLORS[offer.store] }]} />
        <Text style={[s.otherNameText, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={1}>
          {STORE_NAMES[offer.store]}
        </Text>
      </View>
      <Text
        style={[
          hasPrice ? s.otherPrice : s.otherNoPrice,
          { color: hasPrice ? colors.text : colors.textMuted, fontFamily: hasPrice ? fonts.display : fonts.body },
        ]}
        numberOfLines={1}
      >
        {formatPrice(offer)}
      </Text>
    </>
  );
  if (!hasPrice) {
    return (
      <View style={[s.other, layout, { opacity: 0.6 }]} accessible accessibilityLabel={`${STORE_NAMES[offer.store]}, precio no disponible`}>
        {inner}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => Linking.openURL(offer.url)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${STORE_NAMES[offer.store]}, ${spokenPrice(offer)}. Abre la tienda`}
      style={(st: PressState) => [
        s.other,
        layout,
        { borderRadius: radius.row },
        (st.pressed || st.hovered) && { backgroundColor: colors.surfaceAlt },
        focusRing(colors.focus, focused),
      ]}
    >
      {inner}
    </Pressable>
  );
}

export function GameCard({ game, favorite, onToggleFavorite }: { game: GameResult; favorite: boolean; onToggleFavorite: (g: GameResult) => void }) {
  const { colors, radius } = useTheme();
  const { cellWidth } = useGrid();
  const [focused, setFocused] = useState(false);
  const saving = savingsPercent(game);
  const best = game.best;
  const others = game.offers.filter((o) => o !== best);
  const narrow = cellWidth < 240;

  const main = (st: PressState) => [
    s.main,
    { borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
    focusRing(colors.focus, focused),
  ];
  const mainBody = (
    <>
      <Cover game={game} best={best} saving={saving} narrow={narrow} />
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>
        {game.title}
      </Text>
    </>
  );

  // El botón de favorito va fuera del enlace (no se anidan elementos interactivos) y se coloca sobre la fila del título.
  const coverHeight = Math.round((cellWidth * 215) / 460);
  return (
    <View>
      {best ? (
        <Pressable
          onPress={() => Linking.openURL(best.url)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityRole="link"
          accessibilityLabel={`${game.title}. ${STORE_NAMES[best.store]}, ${spokenPrice(best)}, mejor precio. Abre la tienda`}
          style={main}
        >
          {mainBody}
        </Pressable>
      ) : (
        <View style={s.main}>{mainBody}</View>
      )}

      <View style={[s.fav, { top: coverHeight + 1 }]}>
        <FavoriteButton active={favorite} onPress={() => onToggleFavorite(game)} />
      </View>

      {others.length > 0 && (
        <View style={[s.others, { borderTopColor: colors.border }]}>
          {others.map((o) => (
            <OtherOffer key={`${o.store}-${o.storeGameId}`} offer={o} />
          ))}
        </View>
      )}

      {game.mixedCurrency && (
        <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>
          Precios en otras monedas no se comparan
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  main: { borderWidth: 1, borderColor: 'transparent' },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: fontSize.xl, fontWeight: '700' },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  saving: { position: 'absolute', top: 8, left: 0, paddingLeft: 8, paddingRight: 12, paddingVertical: 2 },
  savingText: { fontSize: fontSize.md, fontWeight: '700', fontVariant: ['tabular-nums'] },
  plate: { position: 'absolute', left: 0, bottom: 8, paddingLeft: 8, paddingRight: 16, paddingVertical: 4 },
  plateText: { fontSize: fontSize.price, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  storeChip: {
    position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: 'rgba(8,11,20,0.78)',
  },
  chipTop: { bottom: 'auto', top: 8 },
  plateNarrow: { fontSize: 20, lineHeight: 26 },
  storeChipText: { color: '#E8ECF5', fontSize: fontSize.xs, fontWeight: '600' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontSize: fontSize.md, fontWeight: '600', lineHeight: 22, height: 44, marginTop: 8, paddingLeft: 4, paddingRight: 44 },
  fav: { position: 'absolute', right: 0 },
  others: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, marginTop: 4, paddingTop: 4 },
  other: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 4 },
  otherFull: { width: '100%' },
  otherName: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  otherNameText: { fontSize: fontSize.xs },
  otherPrice: { fontSize: fontSize.sm, fontWeight: '600', fontVariant: ['tabular-nums'] },
  otherNoPrice: { fontSize: fontSize.xs },
  note: { fontSize: fontSize.xs, paddingHorizontal: 4, paddingTop: 4 },
});
