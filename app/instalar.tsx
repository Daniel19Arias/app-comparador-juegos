import { InstallPage } from '../src/web';
import { Fragment } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_PADDING } from '../src/components/useGrid';
import { APK_NOTE, APK_URL, INSTALL_FOOT, INSTALL_SECTIONS, IPA_INTRO, IPA_NOTES, IPA_STEPS, IPA_URL } from '../src/features/install';
import { GITHUB_URL } from '../src/features/share';
import { APPLE, fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';

/** «Instalar Gangazo»: pasos por plataforma. El repositorio queda como enlace secundario. */
function AppInstalar() {
  const { colors, radius } = useTheme();
  const router = useRouter();
  const card = [s.card, { backgroundColor: colors.surface, borderRadius: APPLE ? 16 : radius.plate }];
  const text = { color: colors.text, fontFamily: fonts.body };
  const muted = { color: colors.textMuted, fontFamily: fonts.body };
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Instalar Gangazo" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      {INSTALL_SECTIONS.map((sec) => (
        <Fragment key={sec.title}>
          <Text accessibilityRole="header" aria-level={2} style={[s.h2, text]}>{sec.title}</Text>
          <View style={card}>
            <Text style={[s.p, text]}>{sec.intro}</Text>
            {sec.steps.map((step, i) => (
              <Text key={step} style={[s.p, text]}>{i + 1}. {step}</Text>
            ))}
            {sec.note && <Text style={[s.small, muted]}>{sec.note}</Text>}
          </View>
        </Fragment>
      ))}
      <Text accessibilityRole="header" aria-level={2} style={[s.h2, text]}>Archivo para iPhone (avanzado)</Text>
      <View style={card}>
        <Text style={[s.p, text]}>{IPA_INTRO}</Text>
        {IPA_STEPS.map((step, i) => (
          <Text key={step} style={[s.p, text]}>{i + 1}. {step}</Text>
        ))}
        {IPA_NOTES.map((n) => <Text key={n} style={[s.small, muted]}>{n}</Text>)}
      </View>
      <Pressable onPress={() => { void Linking.openURL(IPA_URL); }} accessibilityRole="link" accessibilityLabel="Descargar la app para iPhone (archivo .ipa)" style={[s.btn, { backgroundColor: colors.accentFill, borderRadius: APPLE ? 999 : radius.row }]}>
        <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Descargar la app para iPhone</Text>
      </Pressable>
      <Text accessibilityRole="header" aria-level={2} style={[s.h2, text]}>Archivo para Android (APK)</Text>
      <Text style={[s.small, muted]}>{APK_NOTE}</Text>
      <Pressable onPress={() => { void Linking.openURL(APK_URL); }} accessibilityRole="link" accessibilityLabel="Descargar la app para Android (archivo APK)" style={[s.btn, { backgroundColor: colors.accentFill, borderRadius: APPLE ? 999 : radius.row }]}>
        <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Descargar la app para Android</Text>
      </Pressable>
      <Text style={[s.p, muted, s.gap]}>{INSTALL_FOOT}</Text>
      <Pressable onPress={() => { void Linking.openURL(GITHUB_URL); }} accessibilityRole="link" accessibilityLabel="Código y descargas en GitHub" style={s.link}>
        <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Código y descargas (GitHub) ↗</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: GRID_PADDING },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 8 },
  card: { padding: 14, gap: 10 },
  p: { fontSize: fontSize.md, lineHeight: 24 },
  small: { fontSize: fontSize.sm, lineHeight: 20 },
  gap: { marginTop: 20 },
  btn: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 16 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 8 },
});

export default function Instalar() {
  return WEB_APP ? <InstallPage /> : <AppInstalar />;
}
