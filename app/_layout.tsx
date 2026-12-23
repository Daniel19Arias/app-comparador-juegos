import { useEffect } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { GestureHandlerRootView } from '../src/lib/gestures';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassTabBar } from '../src/components/GlassTabBar';
import { WebNav } from '../src/components/WebNav';
import { OnboardingPager } from '../src/components/OnboardingPager';
import { LaunchIntro } from '../src/components/LaunchIntro';
import { AutoUpdate } from '../src/components/AutoUpdate';
import { PerfHud } from '../src/components/PerfHud';
import { AccountLinks } from '../src/components/AccountLinks';
import { ClientOnly } from '../src/components/ClientOnly';
import { RouteHead, SeoFallback } from '../src/components/RouteHead';
import { APPLE, WEB_APP, useTheme } from '../src/theme/tokens';
import { WebLayout } from '../src/web';
import { useMounted } from '../src/web/useMounted';
import { registerIfEnabled } from '../src/services/backgroundAlerts';
import { installTracking, track } from '../src/services/track';
import { screenName } from '../src/features/track';
import { pingApp } from '../src/services/appPing';
import { installGlobalErrorReporting } from '../src/services/errorReport';
import { ErrorScreen } from '../src/components/ErrorScreen';

// Texto grande del sistema (Dynamic Type): se respeta hasta ×1,3; más allá desbordaría chips, barras y precios.
if (Platform.OS === 'ios') {
  const cap = { maxFontSizeMultiplier: 1.3 };
  (Text as unknown as { defaultProps?: object }).defaultProps = { ...(Text as unknown as { defaultProps?: object }).defaultProps, ...cap };
  (TextInput as unknown as { defaultProps?: object }).defaultProps = { ...(TextInput as unknown as { defaultProps?: object }).defaultProps, ...cap };
}

/** Expo Router lo usa cuando una pantalla lanza un error al pintarse. */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return <ErrorScreen error={error} retry={retry} />;
}

/** El HTML guardado al desplegar se pinta en el servidor, donde no se sabe qué estilo ha pedido quien visita: ahí manda la configuración. */
const SERVER_WEB = process.env.EXPO_PUBLIC_WEB_APP_STYLE === '1';

const TAB_SCREENS = ['index', 'novedades', 'ajustes'];

export default function Layout() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  // En nativo el contenido no debe quedar bajo la barra de estado ni el indicador de inicio (notch / isla).
  // En web no se aplica: el navegador ya reserva ese espacio. Con la barra flotante (estilo Apple) es ella
  // quien respeta el borde inferior y el contenido pasa por debajo, con relleno al final de cada pantalla.
  const native = Platform.OS !== 'web';
  // Si el usuario activó los avisos en segundo plano, se re-registra la tarea y se comprueba al abrir.
  useEffect(() => { void registerIfEnabled(); }, []);
  // Medición anónima: una señal al día (solo iOS/Android).
  useEffect(() => { void pingApp(); }, []);
  // Seguimiento anónimo de uso (contadores): enlaces de salida y pantallas.
  useEffect(() => { installTracking(); }, []);
  const pathname = usePathname();
  useEffect(() => { track(screenName(pathname)); }, [pathname]);
  // Fallos de JavaScript no capturados (solo iOS/Android).
  useEffect(() => { installGlobalErrorReporting(); }, []);
  const mounted = useMounted();
  if (Platform.OS === 'web' && (mounted ? WEB_APP : SERVER_WEB)) {
    return (
      <>
        <RouteHead />
        <WebLayout>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }} />
            <AccountLinks />
            <OnboardingPager />
          </GestureHandlerRootView>
        </WebLayout>
      </>
    );
  }
  return (
    <>
    <RouteHead />
    <ClientOnly fallback={<SeoFallback />}>
    <GestureHandlerRootView style={{ flex: 1 }}>
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: native ? insets.top : 0, paddingBottom: native && !APPLE ? insets.bottom : 0 }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {/* La cabecera (wordmark + buscador) es propia y vive en app/index.tsx. */}
      <WebNav place="top" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {/* Pestañas de la barra inferior: se cambia de una a otra sin deslizar ni gesto de volver (no son páginas apiladas). */}
        {TAB_SCREENS.map((name) => <Stack.Screen key={name} name={name} options={{ animation: 'none', gestureEnabled: false }} />)}
      </Stack>
      <WebNav place="bottom" />
      <AccountLinks />
      <GlassTabBar />
      <OnboardingPager />
      <PerfHud />
      <AutoUpdate>
        <LaunchIntro />
      </AutoUpdate>
    </View>
    </GestureHandlerRootView>
    </ClientOnly>
    </>
  );
}
