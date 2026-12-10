import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GestureRoot } from '../src/components/GestureRoot';
import { GlassTabBar } from '../src/components/GlassTabBar';
import { OnboardingPager } from '../src/components/OnboardingPager';
import { LaunchIntro } from '../src/components/LaunchIntro';
import { APPLE, useTheme } from '../src/theme/tokens';
import { registerIfEnabled } from '../src/services/backgroundAlerts';

export default function Layout() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  // En nativo el contenido no debe quedar bajo la barra de estado ni el indicador de inicio (notch / isla).
  // En web no se aplica: el navegador ya reserva ese espacio. Con la barra flotante (estilo Apple) es ella
  // quien respeta el borde inferior y el contenido pasa por debajo, con relleno al final de cada pantalla.
  const native = Platform.OS !== 'web';
  // Si el usuario activó los avisos en segundo plano, se re-registra la tarea y se comprueba al abrir.
  useEffect(() => { void registerIfEnabled(); }, []);
  // Web estática: el HTML de cada ruta se prerenderiza solo por su <head> (título, canonical, Open Graph). El contenido
  // depende de lo guardado en el navegador (tema, país, favoritos, «?ios=1»), así que se pinta al montar en el cliente:
  // el primer render (servidor e hidratación) es vacío en ambos lados y no hay discrepancias de hidratación.
  const [mounted, setMounted] = useState(Platform.OS !== 'web');
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return (
    <GestureRoot>
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: native ? insets.top : 0, paddingBottom: native && !APPLE ? insets.bottom : 0 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {/* La cabecera (wordmark + buscador) es propia y vive en app/index.tsx. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      <GlassTabBar />
      <OnboardingPager />
      <LaunchIntro />
    </View>
    </GestureRoot>
  );
}
