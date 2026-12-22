import { MethodPage } from '../src/web';
import { Fragment } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_PADDING } from '../src/components/useGrid';
import { FEEDBACK_ENABLED } from '../src/features/accountsConfig';
import { METHOD_SECTIONS } from '../src/features/method';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';

/** «Cómo comprobamos los precios»: de dónde salen los datos, qué descartamos y qué límites tienen. */
function AppMetodo() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      <ScreenHeader title="Cómo comprobamos los precios" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
      {METHOD_SECTIONS.map((sec) => (
        <Fragment key={sec.title}>
          <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }]}>{sec.title}</Text>
          {sec.body.map((p) => <Text key={p} style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{p}</Text>)}
        </Fragment>
      ))}
      {FEEDBACK_ENABLED && <Text style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>Si ves un precio que no cuadra, cuéntanoslo desde Ajustes, en «Enviar comentarios».</Text>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: GRID_PADDING },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 6 },
  p: { fontSize: fontSize.md, lineHeight: 24, marginTop: 8 },
});

export default function Metodo() {
  return WEB_APP ? <MethodPage /> : <AppMetodo />;
}
