import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { PressableScale } from './PressableScale';
import { reportError } from '../services/errorReport';
import { useTheme, fonts, fontSize } from '../theme/tokens';

/**
 * Pantalla de recuperación cuando una pantalla falla (`ErrorBoundary` de Expo Router): en vez de dejar la app en blanco,
 * dice qué pasó y deja reintentar. El fallo se envía (recortado y sin datos personales) para poder arreglarlo.
 */
export function ErrorScreen({ error, retry }: { error: Error; retry: () => void }) {
  const { colors, radius } = useTheme();
  useEffect(() => { void reportError(error, 'pantalla'); }, [error]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.bg }} accessibilityRole="alert">
      <Text accessibilityRole="header" style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.xl, fontWeight: '800', textAlign: 'center' }}>
        Algo ha fallado
      </Text>
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md, lineHeight: 24, textAlign: 'center', marginTop: 12, maxWidth: 360 }}>
        Esta pantalla no ha podido cargarse. Tus favoritos y avisos siguen guardados. Prueba de nuevo; si se repite, cuéntanoslo desde Ajustes.
      </Text>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel="Reintentar"
        onPress={retry}
        style={{ marginTop: 24, minHeight: 48, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentFill, borderRadius: radius.cover }}
      >
        <Text style={{ color: colors.bg, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Reintentar</Text>
      </PressableScale>
    </View>
  );
}
