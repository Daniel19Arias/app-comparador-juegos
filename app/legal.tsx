import { LegalPage } from '../src/web';
import { Fragment, useState } from 'react';
import { Text, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { LEGAL_SECTIONS, CONTACT_EMAIL } from '../src/features/legal';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, APPLE, WEB_APP } from '../src/theme/tokens';
import { GRID_PADDING } from '../src/components/useGrid';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';

/** Aviso legal y privacidad. */
function AppLegal() {
  const { colors } = useTheme();
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 64 + TAB_BAR_SPACE }]}>
      {APPLE ? (
        <ScreenHeader title="Aviso legal y privacidad" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      ) : (
        <>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onFocus={(e) => setFocused(focusVisible(e))}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel="Volver"
        style={[s.back, focusRing(colors.focus, focused)]}
      >
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>‹ Volver</Text>
      </Pressable>
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Aviso legal y privacidad</Text>
        </>
      )}
      {LEGAL_SECTIONS.map((sec) => (
        <Fragment key={sec.title}>
          <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }]}>{sec.title}</Text>
          {sec.body.map((p) => (
            <Text key={p} style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>{p}</Text>
          ))}
        </Fragment>
      ))}
      {CONTACT_EMAIL && (
        <Pressable onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)} accessibilityRole="link" accessibilityLabel={`Contacto: ${CONTACT_EMAIL}`} style={s.back}>
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Contacto: {CONTACT_EMAIL}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 64 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginTop: 8 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 4 },
  p: { fontSize: fontSize.md, lineHeight: 24, marginTop: 8 },
});

export default function Legal() {
  return WEB_APP ? <LegalPage /> : <AppLegal />;
}
