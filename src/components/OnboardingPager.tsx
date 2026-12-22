import { useRef, useState, type ReactNode } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { useGuide } from '../features/onboarding';
import { ACCOUNT_BENEFITS, favoriteDemoMessage, tourSteps, type TourStep } from '../features/tour';
import { tapLight, tapSelection, tapSuccess } from '../lib/haptics';
import { ACCOUNTS_ENABLED } from '../features/accountsConfig';
import { ANDROID, APPLE, fonts, fontSize, useTheme } from '../theme/tokens';
import type { SFSymbol } from 'expo-symbols';

const DEVICE = Platform.OS === 'web' ? 'dispositivo' : ANDROID ? 'móvil' : 'iPhone';

function useCard() {
  const { colors, radius } = useTheme();
  return { backgroundColor: colors.surface, borderRadius: radius.plate, borderColor: colors.border, borderWidth: StyleSheet.hairlineWidth, padding: 12, width: '100%' as const, gap: 8 };
}

/** Fila de tienda del demo «Compara»: se puede tocar para elegirla. */
function DemoCompare() {
  const { colors } = useTheme();
  const card = useCard();
  const rows = [
    { store: 'Steam', price: '17,49 €' },
    { store: 'GOG', price: '12,49 €', best: true },
    { store: 'Epic', price: '19,99 €' },
  ];
  const [sel, setSel] = useState('GOG');
  return (
    <View style={card}>
      {rows.map((r) => {
        const on = sel === r.store;
        return (
          <Pressable
            key={r.store}
            onPress={() => { tapSelection(); setSel(r.store); }}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${r.store}, ${r.price}${r.best ? ', mejor precio' : ''}`}
            style={[s.demoRow, { backgroundColor: on ? colors.surfaceAlt : 'transparent' }]}
          >
            <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700', flex: 1 }}>{r.store}</Text>
            {r.best && <View style={[s.pill, { backgroundColor: colors.signal }]}><Text style={{ color: colors.onSignal, fontSize: 11, fontWeight: '800' }}>Mejor precio</Text></View>}
            <Text style={{ color: on ? colors.focus : colors.text, fontFamily: fonts.display, fontSize: fontSize.md, fontWeight: '800' }}>{r.price}</Text>
          </Pressable>
        );
      })}
      <Text style={[s.caption, { color: colors.textMuted, fontFamily: fonts.body }]}>{sel === 'GOG' ? 'GOG es la más barata: 5 € menos que Steam.' : `${sel} cuesta más que GOG. Gangazo te lo ordena.`}</Text>
    </View>
  );
}

function DemoDeals() {
  const { colors } = useTheme();
  const card = useCard();
  const items = [{ t: 'Juego de ejemplo A', st: 'Steam', p: '9,99 €', d: '-67%' }, { t: 'Juego de ejemplo B', st: 'GOG', p: '14,99 €', d: '-50%' }];
  return (
    <View style={card}>
      {items.map((i) => (
        <View key={i.t} style={s.demoRow}>
          <View style={[s.thumb, { backgroundColor: colors.surfaceAlt }]} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }} numberOfLines={1}>{i.t}</Text>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>{i.st}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 2 }}>
            <Text style={{ color: colors.focus, fontFamily: fonts.display, fontSize: fontSize.md, fontWeight: '800' }}>{i.p}</Text>
            <View style={[s.pill, { backgroundColor: colors.signal }]}><Text style={{ color: colors.onSignal, fontSize: 11, fontWeight: '800' }}>{i.d}</Text></View>
          </View>
        </View>
      ))}
      <Text style={[s.caption, { color: colors.textMuted, fontFamily: fonts.body }]}>Gratis esta semana · Con Amazon Prime · Más vendidos</Text>
    </View>
  );
}

/** Demo de favoritos: marcar el favorito y elegir un aviso, con el mensaje que explica cada paso. */
function DemoFavorite() {
  const { colors } = useTheme();
  const card = useCard();
  const [saved, setSaved] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const options = ['si baja de 9,99 €', 'en su mínimo histórico', 'con un 30 % de descuento'];
  return (
    <View style={card}>
      <View style={s.demoRow}>
        <View style={[s.thumb, { backgroundColor: colors.surfaceAlt }]} />
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700', flex: 1 }}>Juego de ejemplo</Text>
        <Pressable
          onPress={() => { if (saved) { tapLight(); setAlert(null); } else tapSuccess(); setSaved(!saved); }}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          accessibilityState={{ selected: saved }}
          hitSlop={8}
          style={[s.fav, { backgroundColor: saved ? colors.accentFill : colors.surfaceAlt }]}
        >
          <Icon symbol={(saved ? 'bookmark.fill' : 'bookmark') as SFSymbol} glyph={saved ? '★' : '☆'} size={20} color={saved ? '#FFFFFF' : colors.text} />
        </Pressable>
      </View>
      {saved && (
        <View style={s.chips}>
          {options.map((o) => {
            const on = alert === o;
            return (
              <Pressable key={o} onPress={() => { tapSelection(); setAlert(o); }} accessibilityRole="radio" aria-checked={on} accessibilityState={{ checked: on }} style={[s.chip, { backgroundColor: on ? colors.accentFill : colors.surfaceAlt }]}>
                <Text style={{ color: on ? '#FFFFFF' : colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Text style={[s.caption, { color: colors.textMuted, fontFamily: fonts.body }]} accessibilityLiveRegion="polite">{favoriteDemoMessage(saved, alert)}</Text>
    </View>
  );
}

function DemoVerdict() {
  const { colors } = useTheme();
  const card = useCard();
  const bars = [60, 72, 64, 80, 58, 42, 30];
  return (
    <View style={card}>
      <View style={s.bars}>
        {bars.map((b, i) => <View key={i} style={{ flex: 1, height: b, borderRadius: 4, backgroundColor: i >= 5 ? colors.signal : colors.surfaceAlt }} />)}
      </View>
      <View style={[s.verdict, { backgroundColor: colors.surfaceAlt }]}>
        <Text style={{ color: '#30D158', fontSize: 18, fontWeight: '800' }}>✓</Text>
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700', flex: 1 }}>Está cerca de su precio mínimo registrado.</Text>
      </View>
    </View>
  );
}

function DemoNews() {
  const { colors } = useTheme();
  const card = useCard();
  const rows = [{ t: 'Próximo lanzamiento', s: 'Faltan 30 días' }, { t: 'Rebajas de Steam', s: 'Termina en 5 días' }];
  return (
    <View style={card}>
      {rows.map((r) => (
        <View key={r.t} style={s.demoRow}>
          <View style={[s.date, { backgroundColor: colors.surfaceAlt }]}><Text style={{ color: colors.focus, fontWeight: '800', fontSize: 16 }}>31</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>{r.t}</Text>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>{r.s}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function DemoImport() {
  const { colors } = useTheme();
  const card = useCard();
  const [src, setSrc] = useState('Steam');
  const tips: Record<string, string> = {
    Steam: 'Pega tu SteamID y verás tu lista de deseos y tu biblioteca.',
    Epic: 'Pega los títulos de tu lista (uno por línea): sin inicio de sesión.',
    GOG: 'Pega los títulos de tu lista (uno por línea): sin inicio de sesión.',
  };
  return (
    <View style={card}>
      <View style={s.chips}>
        {Object.keys(tips).map((k) => {
          const on = src === k;
          return (
            <Pressable key={k} onPress={() => { tapSelection(); setSrc(k); }} accessibilityRole="radio" aria-checked={on} accessibilityState={{ checked: on }} style={[s.chip, { backgroundColor: on ? colors.accentFill : colors.surfaceAlt, flex: 1, alignItems: 'center' }]}>
              <Text style={{ color: on ? '#FFFFFF' : colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '800' }}>{k}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[s.caption, { color: colors.textMuted, fontFamily: fonts.body }]} accessibilityLiveRegion="polite">{tips[src]} Marca «Ya lo tengo» para no ver avisos de lo que posees.</Text>
    </View>
  );
}

function AccountBenefits() {
  const { colors } = useTheme();
  const card = useCard();
  return (
    <View style={card}>
      {ACCOUNT_BENEFITS.map((b) => (
        <View key={b} style={s.benefit}>
          <Text style={{ color: '#30D158', fontSize: 16, fontWeight: '800', lineHeight: 22 }}>✓</Text>
          <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20, flex: 1 }}>{b}</Text>
        </View>
      ))}
    </View>
  );
}

function demoFor(step: TourStep): ReactNode {
  switch (step.demo) {
    case 'compare': return <DemoCompare />;
    case 'deals': return <DemoDeals />;
    case 'favorite': return <DemoFavorite />;
    case 'verdict': return <DemoVerdict />;
    case 'news': return <DemoNews />;
    case 'import': return <DemoImport />;
    case 'account': return <AccountBenefits />;
    default: return null;
  }
}

/**
 * Guía de bienvenida a pantalla completa la primera vez (interfaz de app: iPhone, Android y la web con estilo app).
 * Páginas deslizables que enseñan cada apartado con una mini demo que se puede tocar y, al final, ofrece iniciar sesión
 * (explicando para qué sirve) o seguir sin cuenta. Se recuerda en `onboarded.v1`.
 */
export function OnboardingPager() {
  const { colors } = useTheme();
  const { open: show, close: dismiss } = useGuide();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(0)).current;
  const ref = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);
  const [h, setH] = useState(0);
  const steps = tourSteps(ACCOUNTS_ENABLED, DEVICE);
  if (!APPLE || !show) return null;
  const last = page === steps.length - 1;
  const goTo = (p: number) => ref.current?.scrollTo({ x: p * width, animated: true });
  const next = () => {
    tapLight();
    if (last) { dismiss(); return; }
    goTo(page + 1);
  };
  const login = () => {
    tapSuccess();
    dismiss();
    router.push('/cuenta');
  };
  const wide = width >= 600;
  return (
    <View style={[s.wrap, { backgroundColor: colors.bg, paddingTop: Platform.OS === 'web' ? 24 : insets.top + 12, paddingBottom: Platform.OS === 'web' ? 24 : insets.bottom + 12 }]} accessibilityViewIsModal accessibilityLabel="Guía de bienvenida">
      <View style={s.topRow}>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, paddingLeft: 24 }}>{page + 1} de {steps.length}</Text>
        {!last && (
          <Pressable onPress={dismiss} accessibilityRole="button" accessibilityLabel="Saltar la bienvenida" style={s.skip} hitSlop={12}>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md }}>Saltar</Text>
          </Pressable>
        )}
      </View>
      <Animated.ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], {
          useNativeDriver: true,
          listener: (e: { nativeEvent: { contentOffset: { x: number } } }) => {
            const p = Math.round(e.nativeEvent.contentOffset.x / width);
            if (p !== page && p >= 0 && p < steps.length) { tapSelection(); setPage(p); }
          },
        })}
        style={s.pager}
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
      >
        {steps.map((st, i) => {
          const range = [(i - 1) * width, i * width, (i + 1) * width];
          const pop = x.interpolate({ inputRange: range, outputRange: [0.6, 1, 0.6], extrapolate: 'clamp' });
          const fade = x.interpolate({ inputRange: range, outputRange: [0, 1, 0], extrapolate: 'clamp' });
          const slide = x.interpolate({ inputRange: range, outputRange: [60, 0, -60], extrapolate: 'clamp' });
          return (
            <View key={st.key} style={{ width, height: h || undefined }}>
              <ScrollView contentContainerStyle={[s.page, wide && { maxWidth: 520, alignSelf: 'center' }]} showsVerticalScrollIndicator={false}>
                <Animated.View style={{ opacity: fade, transform: [{ scale: pop }, { translateX: slide }] }}>
                  <LinearGradient colors={st.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.badge}>
                    <Icon symbol={st.symbol as SFSymbol} glyph={st.glyph} size={44} color="#FFFFFF" weight="semibold" />
                  </LinearGradient>
                </Animated.View>
                <Animated.View style={{ opacity: fade, transform: [{ translateX: slide }], width: '100%', alignItems: 'center' }}>
                  <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{st.title}</Text>
                  <Text style={[s.text, { color: colors.textMuted, fontFamily: fonts.body }]}>{st.text}</Text>
                </Animated.View>
                <View style={{ width: '100%' }}>{demoFor(st)}</View>
              </ScrollView>
            </View>
          );
        })}
      </Animated.ScrollView>
      <View style={s.dots}>
        {steps.map((st, i) => (
          <Animated.View
            key={st.key}
            style={[s.dot, { backgroundColor: colors.accentFill, opacity: x.interpolate({ inputRange: [(i - 1) * width, i * width, (i + 1) * width], outputRange: [0.25, 1, 0.25], extrapolate: 'clamp' }) }]}
          />
        ))}
      </View>
      {last && ACCOUNTS_ENABLED ? (
        <View style={s.actions}>
          <PressableScale onPress={login} accessibilityRole="button" accessibilityLabel="Iniciar sesión o crear cuenta" style={[s.btn, { backgroundColor: colors.accentFill }]}>
            <Text style={s.btnText}>Iniciar sesión o crear cuenta</Text>
          </PressableScale>
          <PressableScale onPress={dismiss} accessibilityRole="button" accessibilityLabel="Ahora no, empezar sin cuenta" style={[s.btn, { backgroundColor: colors.surfaceAlt }]}>
            <Text style={[s.btnText, { color: colors.text }]}>Ahora no, empezar</Text>
          </PressableScale>
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, textAlign: 'center' }}>Puedes hacerlo cuando quieras desde Ajustes.</Text>
        </View>
      ) : (
        <View style={s.actions}>
          <PressableScale onPress={next} accessibilityRole="button" accessibilityLabel={last ? 'Empezar' : 'Siguiente'} style={[s.btn, { backgroundColor: colors.accentFill }]}>
            <Text style={s.btnText}>{last ? 'Empezar' : 'Siguiente'}</Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, zIndex: 150 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 36 },
  skip: { paddingHorizontal: 20, paddingVertical: 8 },
  pager: { flex: 1 },
  page: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 12, gap: 18, width: '100%' },
  badge: { width: 84, height: 84, borderRadius: 24, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6, textAlign: 'center' },
  text: { fontSize: fontSize.md, lineHeight: 23, textAlign: 'center', marginTop: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 16 },
  dot: { height: 8, width: 8, borderRadius: 4 },
  actions: { gap: 10, paddingHorizontal: 24, width: '100%', maxWidth: 520, alignSelf: 'center' },
  btn: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  btnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10 },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  thumb: { width: 44, height: 28, borderRadius: 6 },
  fav: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, minHeight: 36, justifyContent: 'center' },
  caption: { fontSize: fontSize.sm, lineHeight: 19 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 84 },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12 },
  date: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  benefit: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
});
