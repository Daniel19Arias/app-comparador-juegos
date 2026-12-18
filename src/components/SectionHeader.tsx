import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme, fonts, fontSize, APPLE } from '../theme/tokens';

/** Estilo del título de sección en iPhone (22 pt, negrita, como las secciones de la App Store). */
export const appleTitle = { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.4 };

/** Título de sección con «Ver todo» opcional a la derecha. En la web conserva el aspecto de siempre. */
export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={s.row}>
      <Text accessibilityRole="header" aria-level={2} style={[{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '600' }, APPLE && appleTitle]}>{title}</Text>
      {!!action && onAction && (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={`${action}: ${title}`} hitSlop={10}>
          <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: 16 }}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' } });
