import { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking, type PressableStateCallbackType } from 'react-native';
import { endsInText, spokenFreeGame, type FreeGame } from '../features/freeGames';
import { endingSoonLabel } from '../features/homeStats';
import { CoverArt } from './CoverArt';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { STORE_NAMES } from '../theme/stores';
import { useGrid } from './useGrid';
import { Scrim, FreePlate } from './Plates';
import { StoreRow } from './StoreRow';
import { SectionHeader } from './SectionHeader';
import { useRouter } from 'expo-router';

type PressState = PressableStateCallbackType & { hovered?: boolean };

const MOBILE_CARD_WIDTH = 176;
const WIDE_CARD_WIDTH = 232;

function FreeCard({ game, width }: { game: FreeGame; width: number }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const now = Date.now();
  const ends = endsInText(game.endsAt, now);
  const store = STORE_NAMES[game.store];
  return (
    <Pressable
      onPress={() => Linking.openURL(game.url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={spokenFreeGame(game, now)}
      style={(st: PressState) => [
        { width, borderWidth: 1, borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={game.imageUrl} title={game.title} size="md" label={false} />
        <Scrim />
        <FreePlate label="Gratis" />
      </View>
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={1}>{game.title}</Text>
      <Text style={[s.ends, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={1}>{store}</Text>
      {ends && <Text style={[s.ends, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={1}>{ends}</Text>}
    </Pressable>
  );
}

/** "Gratis esta semana": fila con scroll horizontal en móvil, una sola fila de rejilla en pantallas anchas. */
export function FreeGamesSection({ games, title = 'Gratis esta semana', onGuide = true }: { games: FreeGame[]; title?: string; /** Muestra «Cómo canjear» (en /gratis sobra). */ onGuide?: boolean }) {
  const { colors } = useTheme();
  const { width, numColumns, gap } = useGrid();
  const router = useRouter();
  if (games.length === 0) return null;
  const grid = width >= 640;
  if (APPLE) {
    return (
      <View style={s.block}>
        <SectionHeader title={title} action={onGuide ? 'Cómo canjear' : undefined} onAction={onGuide ? () => router.push('/gratis') : undefined} />
        <View>
          {games.map((g, i) => (
            <StoreRow
              key={g.key}
              uri={g.imageUrl}
              title={g.title}
              subtitle={[STORE_NAMES[g.store], endsInText(g.endsAt, Date.now())].filter(Boolean).join(' · ')}
              action="Gratis"
              badge={endingSoonLabel(g.endsAt, Date.now())}
              onPress={() => Linking.openURL(g.url)}
              label={spokenFreeGame(g, Date.now())}
              last={i === games.length - 1}
            />
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={s.block}>
      <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }]}>{title}</Text>
      {grid ? (
        <View style={[s.grid, { gap }]}>
          {games.slice(0, numColumns + 1).map((g) => <FreeCard key={g.key} game={g} width={WIDE_CARD_WIDTH} />)}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.row, { gap }]}>
          {games.map((g) => <FreeCard key={g.key} game={g} width={MOBILE_CARD_WIDTH} />)}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  bleed: { marginHorizontal: -16 },
  row: { paddingHorizontal: 16 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.sm, fontWeight: '600', lineHeight: 20, marginTop: 8, paddingHorizontal: 4 },
  ends: { fontSize: fontSize.xs, lineHeight: 18, paddingHorizontal: 4 },
});
