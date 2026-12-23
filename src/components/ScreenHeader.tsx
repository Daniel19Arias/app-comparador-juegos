import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from './Icon';
import { APPLE, fonts, useTheme } from '../theme/tokens';

/**
 * Cabecera de pantalla en iPhone: botón de volver circular y título grande (estilo «large title» de iOS).
 * En la web no se usa (cada pantalla conserva su «‹ Volver» subrayado).
 */
export function ScreenHeader({ title, onBack, backLabel = 'Volver' }: { title: string; /** Sin él no hay botón de volver: las pestañas de la barra inferior no lo llevan. */ onBack?: () => void; backLabel?: string }) {
  const { colors } = useTheme();
  if (!APPLE) return null;
  return (
    <View>
      {onBack && <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={backLabel} style={[s.back, { backgroundColor: colors.surface }]}>
        <Icon symbol="chevron.left" glyph="‹" size={18} color={colors.focus} weight="bold" />
      </Pressable>}
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{title}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.9, marginTop: 4 },
});
