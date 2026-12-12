import { useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { SFSymbol } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { useOnboarding } from '../features/onboarding';
import { tapLight, tapSelection } from '../lib/haptics';
import { ACCOUNTS_ENABLED } from '../features/accountsConfig';
import { ANDROID, APPLE, fonts, fontSize, useTheme } from '../theme/tokens';

const SLIDES: { symbol: SFSymbol; glyph: string; colors: [string, string]; title: string; text: string }[] = [
  { symbol: 'magnifyingglass', glyph: '⌕', colors: ['#0A84FF', '#5E5CE6'], title: 'Compara al instante', text: 'Busca un juego y mira su precio en Steam, Epic, GOG, Xbox y PlayStation a la vez.' },
  { symbol: 'bell.badge.fill', glyph: '🔔', colors: ['#FFD60A', '#FF9F0A'], title: 'Guarda y te avisamos', text: 'Marca favoritos y pon un aviso de precio: te lo decimos al abrir la app.' },
  { symbol: 'lock.shield.fill', glyph: '✓', colors: ['#30D158', '#0A9B8A'], title: ACCOUNTS_ENABLED ? 'Tus datos, tuyos' : 'Sin cuenta, sin rastro', text: ACCOUNTS_ENABLED ? `Se guardan en tu ${ANDROID ? 'móvil' : 'iPhone'}. Si quieres, crea una cuenta para llevarlos a otros dispositivos.` : `Todo se queda en tu ${ANDROID ? 'móvil' : 'iPhone'}. Nada de registros ni cuentas.` },
];

/**
 * Bienvenida a pantalla completa la primera vez (solo iPhone): tres páginas deslizables con icono animado,
 * puntos y botón «Siguiente / Empezar». Se recuerda en `onboarded.v1` (el mismo aviso en línea de la web no sale en iPhone).
 */
export function OnboardingPager() {
  const { colors } = useTheme();
  const { show, dismiss } = useOnboarding();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(0)).current;
  const ref = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const [h, setH] = useState(0);
  if (!APPLE || !show) return null;
  const last = page === SLIDES.length - 1;
  const next = () => {
    tapLight();
    if (last) { dismiss(); return; }
    ref.current?.scrollTo({ x: (page + 1) * width, animated: true });
  };
  return (
    <View style={[s.wrap, { backgroundColor: colors.bg, paddingTop: Platform.OS === 'web' ? 24 : insets.top + 12, paddingBottom: Platform.OS === 'web' ? 24 : insets.bottom + 12 }]} accessibilityViewIsModal>
      <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Saltar la bienvenida" style={s.skip} hitSlop={12}>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md }}>Saltar</Text>
      </Pressable>
      <Animated.ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
        onMomentumScrollEnd={(e) => { const p = Math.round(e.nativeEvent.contentOffset.x / width); if (p !== page) { tapSelection(); setPage(p); } }}
        style={s.pager}
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
      >
        {SLIDES.map((sl, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          const pop = x.interpolate({ inputRange: range, outputRange: [0.5, 1, 0.5], extrapolate: 'clamp' });
          const fade = x.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' });
          const slide = x.interpolate({ inputRange: range, outputRange: [60, 0, -60], extrapolate: 'clamp' });
          return (
            <View key={sl.title} style={[s.page, { width, height: h || undefined }]}>
              <Animated.View style={{ opacity: fade, transform: [{ scale: pop }, { translateX: slide }] }}>
                <LinearGradient colors={sl.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.badge}>
                  <Icon symbol={sl.symbol} glyph={sl.glyph} size={72} color="#FFFFFF" weight="semibold" />
                </LinearGradient>
              </Animated.View>
              <Animated.View style={{ opacity: fade, transform: [{ translateX: slide }] }}>
                <Text style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{sl.title}</Text>
                <Text style={[s.text, { color: colors.textMuted, fontFamily: fonts.body }]}>{sl.text}</Text>
              </Animated.View>
            </View>
          );
        })}
      </Animated.ScrollView>
      <View style={s.dots}>
        {SLIDES.map((sl, i) => (
          <Animated.View
            key={sl.title}
            style={[s.dot, { backgroundColor: colors.focus, opacity: x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [0.25, 1, 0.25], extrapolate: 'clamp' }), width: 8 }]}
          />
        ))}
      </View>
      <PressableScale onPress={next} accessibilityRole="button" accessibilityLabel={last ? 'Empezar' : 'Siguiente'} style={[s.btn, { backgroundColor: colors.focus }]}>
        <Text style={s.btnText}>{last ? 'Empezar' : 'Siguiente'}</Text>
      </PressableScale>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, zIndex: 150 },
  skip: { alignSelf: 'flex-end', paddingHorizontal: 20, paddingVertical: 8 },
  pager: { flex: 1 },
  page: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36, gap: 36 },
  badge: { width: 156, height: 156, borderRadius: 40, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 24, shadowOffset: { width: 0, height: 12 } },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.8, textAlign: 'center' },
  text: { fontSize: fontSize.lg, lineHeight: 26, textAlign: 'center', marginTop: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 },
  dot: { height: 8, borderRadius: 4 },
  btn: { marginHorizontal: 24, minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
});
