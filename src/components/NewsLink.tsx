import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE } from '../theme/tokens';

/** Enlace de cabecera a la pantalla de novedades. */
export function NewsLink() {
  const { colors, radius } = useTheme();
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      onPress={() => router.push('/novedades')}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel="Novedades y próximos lanzamientos"
      style={[{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, focused)]}
    >
      <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Novedades</Text>
    </Pressable>
  );
}
