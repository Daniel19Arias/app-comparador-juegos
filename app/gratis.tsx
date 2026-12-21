import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { FreeGamesSection } from '../src/components/FreeGamesSection';
import { PushToggle } from '../src/components/PushToggle';
import { PrimeSection } from '../src/components/PrimeSection';
import { REDEEM_SECTIONS } from '../src/features/redeem';
import { useFreeGames } from '../src/features/useStoredState';
import { STORE_COLORS } from '../src/theme/stores';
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
      <Source color={STORE_COLORS.epic} name="Epic Games Store" rule="Gratis para todos: solo necesitas una cuenta de Epic (también gratuita)." />
      <View style={s.block}><FreeGamesSection games={games} title="Gratis ahora en Epic" onGuide={false} /></View>
      <View style={s.block}><PushToggle /></View>
      <Source color="#FF9900" name="Amazon Prime" rule="Solo si eres miembro de Prime: sin suscripción no son gratis." />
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

/** Banda que dice de dónde vienen los juegos de debajo y quién puede canjearlos. */
function Source({ color, name, rule }: { color: string; name: string; rule: string }) {
  const { colors } = useTheme();
  return (
    <View style={[s.source, { backgroundColor: colors.surface, borderLeftColor: color }]}>
      <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '800' }}>{name}</Text>
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20 }}>{rule}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  source: { marginTop: 28, padding: 12, gap: 2, borderLeftWidth: 4, borderRadius: 6 },
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING },
  block: { marginTop: 16 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 6 },
  p: { fontSize: fontSize.md, lineHeight: 24, marginTop: 8, maxWidth: 720 },
});
