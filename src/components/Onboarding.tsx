import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useOnboarding, ONBOARDING_STEPS } from '../features/onboarding';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, APPLE } from '../theme/tokens';

/** Bienvenida breve la primera vez; «Entendido» la cierra para siempre en este dispositivo. */
export function Onboarding() {
  const { colors, radius } = useTheme();
  const { show, dismiss } = useOnboarding();
  const [focused, setFocused] = useState(false);
  if (!show || APPLE) return null; // en iPhone la bienvenida es `OnboardingPager`
  return (
    <View accessibilityRole="summary" accessibilityLabel="Cómo funciona" style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }]}>
      <Text accessibilityRole="header" style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg }}>Así funciona</Text>
      {ONBOARDING_STEPS.map((st, i) => (
        <Text key={st.title} style={[s.line, { color: colors.text, fontFamily: fonts.body }]}>
          <Text style={{ fontWeight: '700' }}>{i + 1}. {st.title}. </Text>
          <Text style={{ color: colors.textMuted }}>{st.text}</Text>
        </Text>
      ))}
      <Pressable
        onPress={dismiss}
        accessibilityRole="button"
        accessibilityLabel="Entendido, cerrar la bienvenida"
        onFocus={(e) => setFocused(focusVisible(e))}
        onBlur={() => setFocused(false)}
        style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, focused)]}
      >
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Entendido</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderWidth: 1, padding: 14, marginTop: 16, gap: 6 },
  line: { fontSize: fontSize.sm, lineHeight: 20 },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 6 },
});
