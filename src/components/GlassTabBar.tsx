import { pressTabHome } from '../features/tabHome';
import { useAlertBadge } from '../features/badgeStore';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from './Glass';
import { PressableScale } from './PressableScale';
import { Icon } from './Icon';
import type { SFSymbol } from 'expo-symbols';
import { tapSelection } from '../lib/haptics';
import { ANDROID, APPLE, WEB_APP, fonts, fontSize, useReducedMotion, useTheme } from '../theme/tokens';

type TabKey = 'buscar' | 'favoritos' | 'novedades' | 'ajustes';

const TABS: { key: TabKey; label: string; symbol: SFSymbol; glyph: string }[] = [
  { key: 'buscar', label: 'Inicio', symbol: 'house.fill', glyph: '⌂' },
  { key: 'favoritos', label: 'Favoritos', symbol: 'bookmark.fill', glyph: '★' },
  { key: 'novedades', label: 'Novedades', symbol: 'sparkles', glyph: '✦' },
  { key: 'ajustes', label: 'Ajustes', symbol: 'gearshape.fill', glyph: '⚙' },
];

/** Espacio que ocupa la barra flotante: súmalo al final del contenido de cada pantalla para que nada quede debajo. */
export const TAB_BAR_SPACE = WEB_APP ? 0 : ANDROID ? 88 : APPLE ? 100 : 0;

/** Barra de pestañas flotante de vidrio (estilo iOS). Solo en el estilo Apple; en la web normal no se pinta. */
export function GlassTabBar() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { fav } = useGlobalSearchParams<{ fav?: string }>();
  const badge = useAlertBadge();
  // En pantallas de 320-380 px las 4 pestañas de 76 px se salían de la pantalla: se reparten el ancho disponible.
  const winW = useWindowDimensions().width;
  const tabW = Math.max(60, Math.min(76, Math.floor((winW - 16 - 10 - 12) / 4)));
  const active: TabKey | null =
    pathname === '/novedades' ? 'novedades' : pathname === '/ajustes' ? 'ajustes' : pathname === '/' ? (fav === '1' ? 'favoritos' : 'buscar') : null;
  // Píldora que se desliza (con resorte) hacia la pestaña activa.
  const layouts = useRef<Partial<Record<TabKey, { x: number; w: number }>>>({}).current;
  const [measured, setMeasured] = useState(0);
  const px = useRef(new Animated.Value(0)).current;
  const pw = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const l = active ? layouts[active] : undefined;
    if (!l) return;
    if (!placed.current || reduced || ANDROID) { px.setValue(l.x); pw.setValue(l.w); placed.current = true; return; }
    Animated.parallel([
      Animated.spring(px, { toValue: l.x, useNativeDriver: false, speed: 14, bounciness: 9 }),
      Animated.spring(pw, { toValue: l.w, useNativeDriver: false, speed: 14, bounciness: 9 }),
    ]).start();
  }, [active, measured, px, pw, layouts, reduced]);
  if (!APPLE) return null;
  const go = (key: TabKey) => {
    tapSelection();
    if (key === 'novedades') router.navigate('/novedades');
    else if (key === 'ajustes') router.navigate('/ajustes');
    else if (key === 'buscar' && active === 'buscar') pressTabHome();
    else router.navigate({ pathname: '/', params: { fav: key === 'favoritos' ? '1' : '0' } });
  };
  if (ANDROID) {
    // Material 3 NavigationBar: pegada abajo, ancho completo, indicador en píldora tras el icono activo.
    const indicator = isDark ? '#3D3880' : '#DEDBFF';
    return (
      <View style={[s.navBar, { backgroundColor: colors.surface, paddingBottom: Platform.OS === 'web' ? 8 : Math.max(insets.bottom, 8) }]} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <PressableScale
              key={t.key}
              onPress={() => go(t.key)}
              accessibilityRole="tab"
              aria-selected={on} accessibilityState={{ selected: on }}
              accessibilityLabel={t.label}
              style={s.navItem}
            >
              <View style={[s.navIndicator, { backgroundColor: on ? indicator : 'transparent' }]}>
                <Icon symbol={t.symbol} glyph={t.glyph} size={22} color={on ? colors.text : colors.textMuted} />
                {t.key === 'favoritos' && badge > 0 && (
                  <View style={s.badge} accessibilityLabel={`${badge} avisos cumplidos`}>
                    <Text style={s.badgeText}>{badge > 9 ? '9+' : badge}</Text>
                  </View>
                )}
              </View>
              <Text style={{ color: on ? colors.text : colors.textMuted, fontFamily: fonts.body, fontSize: 12, fontWeight: on ? '700' : '500', marginTop: 4 }}>{t.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    );
  }
  const bottom = Platform.OS === 'web' ? 12 : Math.max(insets.bottom - 14, 10);
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom }]}>
      <Glass solid style={s.bar} intensity={80}>
        {active && measured > 0 && (
          <Animated.View pointerEvents="none" style={[s.pill, { left: px, width: pw, backgroundColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)' }]} />
        )}
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <View key={t.key} onLayout={(e) => { const { x, width } = e.nativeEvent.layout; layouts[t.key] = { x, w: width }; setMeasured((n) => n + 1); }}>
            <PressableScale
              scaleTo={0.9}
              onPress={() => go(t.key)}
              accessibilityRole="tab"
              aria-selected={on} accessibilityState={{ selected: on }}
              accessibilityLabel={t.label}
              style={[s.tab, { minWidth: tabW, paddingHorizontal: tabW < 76 ? 2 : 8 }]}
            >
              <View>
                <Icon symbol={t.symbol} glyph={t.glyph} size={22} color={on ? colors.focus : colors.textMuted} />
                {t.key === 'favoritos' && badge > 0 && (
                  <View style={s.badge} accessibilityLabel={`${badge} avisos cumplidos`}>
                    <Text style={s.badgeText}>{badge > 9 ? '9+' : badge}</Text>
                  </View>
                )}
              </View>
              <Text style={{ color: on ? colors.focus : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: on ? '700' : '500', marginTop: 2 }}>{t.label}</Text>
            </PressableScale>
            </View>
          );
        })}
      </Glass>
    </View>
  );
}

const s = StyleSheet.create({
  navBar: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50, flexDirection: 'row', paddingTop: 12, elevation: 8 },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 56 },
  navIndicator: { width: 64, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 50 },
  badge: { position: 'absolute', top: -4, right: -10, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', lineHeight: 14 },
  bar: { flexDirection: 'row', padding: 5, gap: 4, borderRadius: 32 },
  pill: { position: 'absolute', top: 5, bottom: 5, borderRadius: 27 },
  tab: { minWidth: 76, minHeight: 58, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
});
