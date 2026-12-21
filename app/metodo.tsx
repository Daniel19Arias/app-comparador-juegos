import { Fragment } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { GRID_PADDING } from '../src/components/useGrid';
import { METHOD_SECTIONS } from '../src/features/method';
import { fonts, fontSize, useTheme } from '../src/theme/tokens';

/** «Cómo comprobamos los precios»: de dónde salen los datos, qué descartamos y qué límites tienen. */
export default function Metodo() {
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
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: GRID_PADDING },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 6 },
  p: { fontSize: fontSize.md, lineHeight: 24, marginTop: 8 },
});
