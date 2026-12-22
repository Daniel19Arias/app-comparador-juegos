import { FreePage } from '../src/web';
import { Fragment, useState } from 'react';
import { RedeemDemo } from '../src/components/RedeemDemo';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { useEffect } from 'react';
import { FreeToday } from '../src/components/FreeToday';
import { freeTitleTag } from '../src/features/seo';
import { PushToggle } from '../src/components/PushToggle';
import { PrimeSection } from '../src/components/PrimeSection';
import { REDEEM_SECTIONS } from '../src/features/redeem';
import { useFreeGamesState } from '../src/features/useStoredState';
import { STORE_COLORS } from '../src/theme/stores';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';

/** «Juegos gratis y cómo canjearlos»: lo que hay ahora (Epic y Prime) y los pasos para reclamarlo. */
function AppGratis() {
  const { colors } = useTheme();
  const router = useRouter();
  const [reload, setReload] = useState(0);
  const [written, setWritten] = useState(false);
  const { games, status } = useFreeGamesState(reload);
  // Título de la pestaña con el juego y la fecha reales cuando los hay (el HTML prerenderizado lleva el genérico).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const prev = document.title;
    const t = freeTitleTag(games, Date.now());
    if (t) document.title = t;
    return () => { document.title = prev; };
  }, [games]);
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Juegos gratis y cómo canjearlos" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      <Source color={STORE_COLORS.epic} name="Epic Games" rule="Gratis para todos: solo necesitas una cuenta de Epic (también gratuita)." />
      <View style={s.block}>
        {status !== 'ready' || games.length > 0 ? (
          <FreeToday games={games} status={status} onRetry={() => setReload((k) => k + 1)} title="Gratis ahora en Epic Games" guide={false} />
        ) : (
          <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body, marginTop: 0 }]}>
            Ahora mismo no tenemos ningún juego gratis de Epic Games vigente. La tienda cambia sus regalos con frecuencia: vuelve más tarde.
          </Text>
        )}
      </View>
      <View style={s.block}><PushToggle /></View>
      <Source color="#FF9900" name="Amazon Prime" rule="Solo si eres miembro de Prime: sin suscripción no son gratis." />
      <View style={s.block}><PrimeSection /></View>
      <View style={s.block}><RedeemDemo /></View>
      <Pressable onPress={() => setWritten((v) => !v)} accessibilityRole="button" aria-expanded={written} accessibilityState={{ expanded: written }} style={s.block}>
        <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>{written ? 'Ocultar los pasos por escrito' : 'Leer los pasos por escrito'}</Text>
      </Pressable>
      {written && REDEEM_SECTIONS.map((sec) => (
        <Fragment key={sec.title}>
          <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }]}>{sec.title}</Text>
          {sec.body.map((p) => <Text key={p} style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{p}</Text>)}
          {sec.steps?.map((step, i) => <Text key={step} style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{i + 1}. {step}</Text>)}
          {sec.note && <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>{sec.note}</Text>}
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

export default function Gratis() {
  return WEB_APP ? <FreePage /> : <AppGratis />;
}
