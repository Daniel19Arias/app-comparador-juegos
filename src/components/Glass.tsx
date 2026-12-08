import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { APPLE, useTheme } from '../theme/tokens';

/**
 * Superficie de «vidrio»: material translúcido con desenfoque del sistema (UIBlurEffect) y borde de luz,
 * lo más cercano al Liquid Glass que permite Expo SDK 52. Fuera del estilo Apple es una superficie sólida.
 */
export function Glass({ style, intensity = 70, children }: { style?: StyleProp<ViewStyle>; intensity?: number; children?: ReactNode }) {
  const { colors, isDark } = useTheme();
  if (!APPLE) return <View style={[{ backgroundColor: colors.surface }, style]}>{children}</View>;
  return (
    <BlurView
      intensity={intensity}
      tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
      style={[s.glass, { borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.75)' }, style]}
    >
      {children}
    </BlurView>
  );
}

const s = StyleSheet.create({
  glass: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
});
