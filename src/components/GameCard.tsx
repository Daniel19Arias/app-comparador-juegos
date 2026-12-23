import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Linking, type PressableStateCallbackType } from 'react-native';
import { useRouter } from 'expo-router';
import type { GameResult } from '../services/compare';
import type { Offer } from '../stores/types';
import { CoverArt } from './CoverArt';
import { APPLE, useTheme, useDepth, fonts, fontSize, focusRing, UNDERLINE } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';
import { useGrid } from './useGrid';
import { FavoriteButton } from './FavoriteButton';
import { openCardMenu } from '../features/cardMenu';
import { discountPercent } from '../features/filters';
import { formatMoney, spokenMoney, spokenBestPrice } from '../features/money';
import { bestStoresText } from '../features/ties';
import { savingsLine } from '../features/savings';
import { Scrim, SavingTag, PricePlate, StoreChip, LowBand } from './Plates';

export { STORE_NAMES, discountPercent };

type PressState = PressableStateCallbackType & { hovered?: boolean };

export function formatPrice(o: Offer): string {
  return o.price == null ? 'Sin precio ahora' : formatMoney(o.price, o.currency);
}

export const spokenPrice = (o: Offer) => (o.price == null ? 'precio no disponible' : spokenMoney(o.price, o.currency));

function Cover({ game, best, saving, narrow }: { game: GameResult; best: Offer | null; saving: number | null; narrow: boolean }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  return (
    <View style={[{ borderRadius: radius.cover }, APPLE && depth.card]}>
    <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
      <CoverArt uri={game.imageUrl} title={game.title} size="md" centered />
      {best && <Scrim />}
      {saving != null && <SavingTag pct={saving} />}
      {best && best.price != null && (
        <>
          <PricePlate text={formatPrice(best)} label={spokenBestPrice(best.price, best.currency, bestStoresText(game), saving)} narrow={narrow} />
          <StoreChip name={STORE_NAMES[best.store]} top={narrow} />
        </>
      )}
    </View>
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

export function GameCard({ game, favorite, onToggleFavorite, historicLow = false, owned = false }: { game: GameResult; favorite: boolean; onToggleFavorite: (g: GameResult) => void; historicLow?: boolean; owned?: boolean }) {
  const { colors, radius } = useTheme();
  const { cellWidth } = useGrid();
  const [focused, setFocused] = useState(false);
  const router = useRouter();
  const saving = discountPercent(game);
  const best = game.best;
  const others = game.offers.filter((o) => o !== best);
  const narrow = cellWidth < 240;
  const saveText = savingsLine(game);

  const main = (st: PressState) => [
    s.main,
    { borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : historicLow ? colors.signal : 'transparent' },
    historicLow && { borderWidth: 3, overflow: 'hidden' as const },
    APPLE && st.pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
    focusRing(colors.focus, focused),
  ];
  const mainBody = (
    <>
      <Cover game={game} best={best} saving={saving} narrow={narrow} />
      {historicLow && <LowBand height={LOW_BAND_H} />}
      {game.imageUrl ? (
        <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }, APPLE && { letterSpacing: -0.3, fontWeight: '700' }]} numberOfLines={2}>
          {game.title}
        </Text>
      ) : (
        <View style={s.title} />
      )}
    </>
  );

  // El botón de favorito va fuera del enlace (no se anidan elementos interactivos) y se coloca sobre la fila del título.
  const coverHeight = Math.round((cellWidth * 215) / 460);
  return (
    <View>
      {best ? (
        <Pressable
          onPress={() => router.push({ pathname: '/juego/[key]', params: { key: game.key } })}
          onLongPress={() => openCardMenu({ game, favorite, onToggleFavorite: () => onToggleFavorite(game), onOpenDetail: () => router.push({ pathname: '/juego/[key]', params: { key: game.key } }) })}
          delayLongPress={350}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityRole="link"
          accessibilityLabel={`${game.title}. ${best.price != null ? spokenBestPrice(best.price, best.currency, bestStoresText(game), saving) : STORE_NAMES[best.store]}.${historicLow ? ' En su mínimo registrado.' : ''} Abre la ficha`}
          style={main}
        >
          {mainBody}
        </Pressable>
      ) : (
        <View style={s.main}>{mainBody}</View>
      )}

      <Pressable
        onPress={() => router.push({ pathname: '/juego/[key]', params: { key: game.key } })}
        accessibilityRole="link"
        accessibilityLabel={`Ver historial de precios de ${game.title}`}
        style={s.detail}
      >
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Ver historial</Text>
      </Pressable>

      {owned && <Text style={[s.saveLine, { color: colors.textMuted, fontFamily: fonts.body, fontWeight: '600' }]}>Ya lo tienes</Text>}

      {saveText && <Text style={[s.saveLine, { color: colors.text, fontFamily: fonts.body }]}>{saveText}</Text>}

      <View style={[s.fav, { top: coverHeight + 1 + (historicLow ? LOW_BAND_H : 0) }]}>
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

const LOW_BAND_H = 30;

const s = StyleSheet.create({
  main: { borderWidth: 1, borderColor: 'transparent' },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: fontSize.xl, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  title: { fontSize: fontSize.md, fontWeight: '800', lineHeight: 22, height: 44, marginTop: 8, paddingLeft: 4, paddingRight: 44 },
  fav: { position: 'absolute', right: 0 },
  others: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, marginTop: 4, paddingTop: 4 },
  other: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 4 },
  otherFull: { width: '100%' },
  otherName: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  otherNameText: { fontSize: fontSize.xs },
  otherPrice: { fontSize: fontSize.sm, fontWeight: '600', fontVariant: ['tabular-nums'] },
  otherNoPrice: { fontSize: fontSize.xs },
  saveLine: { fontSize: fontSize.xs, paddingHorizontal: 4, paddingTop: 4, paddingBottom: 4 },
  note: { fontSize: fontSize.xs, paddingHorizontal: 4, paddingTop: 4 },
  detail: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 4 },
});
