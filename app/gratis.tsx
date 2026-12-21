import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { FreeGamesSection } from '../src/components/FreeGamesSection';
import { PrimeSection } from '../src/components/PrimeSection';
import { REDEEM_SECTIONS } from '../src/features/redeem';
import { useFreeGames } from '../src/features/useStoredState';
import { fonts, fontSize, useTheme } from '../src/theme/tokens';

/** «Juegos gratis y cómo canjearlos»: lo que hay ahora (Epic y Prime) y los pasos para reclamarlo. */
export default function Gratis() {
  const { colors } = useTheme();
  const router = useRouter();
  const [reload] = useState(0);
  const games = useFreeGames(reload);
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Juegos gratis y cómo canjearlos" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      <View style={s.block}><FreeGamesSection games={games} /></View>
      <View style={s.block}><PrimeSection /></View>
      {REDEEM_SECTIONS.map((sec) => (
        <Fragment key={sec.title}>
          <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }]}>{sec.title}</Text>
          {sec.body.map((p) => <Text key={p} style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{p}</Text>)}
        </Fragment>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING },
  block: { marginTop: 16 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 6 },
  p: { fontSize: fontSize.md, lineHeight: 24, marginTop: 8, maxWidth: 720 },
});
