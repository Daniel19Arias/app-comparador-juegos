import { appleTitle } from './SectionHeader';
import { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking, type PressableStateCallbackType } from 'react-native';
import primeJson from '../../data/prime.json';
import { parsePrime, primeWhen, primeWhenShort, redeemStoreId, PRIME_REDEEM_NAMES, type PrimeGame } from '../features/prime';
import { CoverArt } from './CoverArt';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { STORE_COLORS } from '../theme/stores';
import { useGrid } from './useGrid';
import { StoreRow } from './StoreRow';

type PressState = PressableStateCallbackType & { hovered?: boolean };

const MOBILE_CARD_WIDTH = 176;
const WIDE_CARD_WIDTH = 232;

function PrimeCard({ game, url, width }: { game: PrimeGame; url: string; width: number }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const where = PRIME_REDEEM_NAMES[game.redeemOn];
  const storeId = redeemStoreId(game.redeemOn);
  const when = primeWhen(game);
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${game.title}. ${when}. Se canjea en ${where} con Amazon Prime. Abre la página de canje`}
      style={(st: PressState) => [{ width, opacity: st.hovered || st.pressed ? 0.85 : 1 }, focusRing(colors.focus, focused)]}
    >
      <View style={[s.cover, { borderRadius: radius.cover }, !game.available && { opacity: 0.7 }]}>
        <CoverArt uri={null} title={game.title} size="md" />
      </View>
      <View style={s.where}>
        <View style={[s.dot, { backgroundColor: storeId ? STORE_COLORS[storeId] : colors.textMuted }]} />
        <Text style={[s.whereText, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={1}>{where}</Text>
      </View>
      <Text style={[s.when, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={2}>{when}</Text>
    </Pressable>
  );
}

/** «Con Amazon Prime»: juegos de PC que se canjean con la suscripción y se quedan en la cuenta de la tienda. Lista manual en data/prime.json. */
export function PrimeSection() {
  const { colors } = useTheme();
  const { width, gap } = useGrid();
  const { games, claimUrl } = parsePrime(primeJson, Date.now());
  if (games.length === 0) return null;
  const grid = width >= 640;
  if (APPLE) {
    return (
      <View style={s.block}>
        <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }, appleTitle]}>Con Amazon Prime</Text>
        <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>Hace falta Amazon Prime activo para canjearlos. Después se quedan en tu cuenta de la tienda.</Text>
        <View>
          {games.map((g, i) => (
            <StoreRow
              key={g.key}
              title={g.title}
              wholeTitle
              subtitle={`${PRIME_REDEEM_NAMES[g.redeemOn]}\n${primeWhenShort(g)}`}
              action={g.available ? 'Canjear' : 'Ver'}
              onPress={() => Linking.openURL(claimUrl)}
              label={`${g.title}. ${primeWhen(g)}. Se canjea en ${PRIME_REDEEM_NAMES[g.redeemOn]} con Amazon Prime`}
              last={i === games.length - 1}
            />
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={s.block}>
      <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }, APPLE && appleTitle]}>Con Amazon Prime</Text>
      <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Hace falta Amazon Prime activo para canjearlos. Después se quedan en tu cuenta de la tienda.
      </Text>
      {grid ? (
        <View style={[s.grid, { gap }]}>
          {games.map((g) => <PrimeCard key={g.key} game={g} url={claimUrl} width={WIDE_CARD_WIDTH} />)}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.row, { gap }]}>
          {games.map((g) => <PrimeCard key={g.key} game={g} url={claimUrl} width={MOBILE_CARD_WIDTH} />)}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '800' },
  note: { fontSize: fontSize.xs, lineHeight: 18, marginTop: -6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  bleed: { marginHorizontal: -16 },
  row: { paddingHorizontal: 16 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  where: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingHorizontal: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  whereText: { fontSize: fontSize.sm, fontWeight: '800' },
  when: { fontSize: fontSize.xs, lineHeight: 18, paddingHorizontal: 4 },
});
