import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../src/theme/tokens';

export default function Layout() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  // En nativo el contenido no debe quedar bajo la barra de estado ni el indicador de inicio (notch / isla).
  // En web no se aplica: el navegador ya reserva ese espacio.
  const native = Platform.OS !== 'web';
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: native ? insets.top : 0, paddingBottom: native ? insets.bottom : 0 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {/* La cabecera (wordmark + buscador) es propia y vive en app/index.tsx. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
    </View>
  );
}
