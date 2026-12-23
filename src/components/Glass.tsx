import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { ANDROID, IOS, useTheme } from '../theme/tokens';

/**
 * Superficie de «vidrio»: material translúcido con desenfoque del sistema (UIBlurEffect) y borde de luz,
 * lo más cercano al Liquid Glass que permite Expo SDK 52. Fuera del estilo Apple es una superficie sólida.
 */
export function Glass({ style, intensity = 70, solid = false, children }: { /** Barras sobre contenido que se desplaza: se tapa casi del todo para que se lean. */ solid?: boolean; style?: StyleProp<ViewStyle>; intensity?: number; children?: ReactNode }) {
  const { colors, isDark } = useTheme();
  if (!IOS) return <View style={[{ backgroundColor: colors.surface }, ANDROID && { elevation: 2 }, style]}>{children}</View>;
  return (
    <BlurView
      intensity={intensity}
      tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
      style={[s.glass, { borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.75)' }, style]}
    >
      {/* Velo del color del fondo: el desenfoque solo dejaba leer el texto de debajo a través de la barra. */}
      {solid && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? `rgba(28,28,30,${VEIL})` : `rgba(255,255,255,${VEIL})` }]} />}
      {children}
    </BlurView>
  );
}

/** El material del sistema en iPhone ya es bastante opaco; la imitación de la web, no. */
const VEIL = Platform.OS === 'web' ? 0.82 : 0.45;

const s = StyleSheet.create({
  glass: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
});
