import { Platform, StyleSheet, Text, View } from 'react-native';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from './Glass';
import { PressableScale } from './PressableScale';
import { Icon } from './Icon';
import type { SFSymbol } from 'expo-symbols';
import { tapSelection } from '../lib/haptics';
import { APPLE, fonts, fontSize, useTheme } from '../theme/tokens';

type TabKey = 'buscar' | 'favoritos' | 'novedades';

const TABS: { key: TabKey; label: string; symbol: SFSymbol; glyph: string }[] = [
  { key: 'buscar', label: 'Buscar', symbol: 'magnifyingglass', glyph: '⌕' },
  { key: 'favoritos', label: 'Favoritos', symbol: 'bookmark.fill', glyph: '★' },
  { key: 'novedades', label: 'Novedades', symbol: 'sparkles', glyph: '✦' },
];

/** Espacio que ocupa la barra flotante: súmalo al final del contenido de cada pantalla para que nada quede debajo. */
export const TAB_BAR_SPACE = APPLE ? 100 : 0;

/** Barra de pestañas flotante de vidrio (estilo iOS). Solo en el estilo Apple; en la web normal no se pinta. */
export function GlassTabBar() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { fav } = useGlobalSearchParams<{ fav?: string }>();
  if (!APPLE) return null;
  const active: TabKey | null =
    pathname === '/novedades' ? 'novedades' : pathname === '/' ? (fav === '1' ? 'favoritos' : 'buscar') : null;
  const go = (key: TabKey) => {
    tapSelection();
    if (key === 'novedades') router.navigate('/novedades');
    else router.navigate({ pathname: '/', params: { fav: key === 'favoritos' ? '1' : '0' } });
  };
  const bottom = Platform.OS === 'web' ? 12 : Math.max(insets.bottom - 14, 10);
  return (
    <View pointerEvents="box-none" style={[s.wrap, { bottom }]}>
      <Glass style={s.bar} intensity={80}>
        {TABS.map((t) => {
          const on = t.key === active;
          return (
            <PressableScale
              key={t.key}
              scaleTo={0.9}
              onPress={() => go(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t.label}
              style={[s.tab, on && { backgroundColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)' }]}
            >
              <Icon symbol={t.symbol} glyph={t.glyph} size={22} color={on ? colors.focus : colors.textMuted} />
              <Text style={{ color: on ? colors.focus : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: on ? '700' : '500', marginTop: 2 }}>{t.label}</Text>
            </PressableScale>
          );
        })}
      </Glass>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 50 },
  bar: { flexDirection: 'row', padding: 5, gap: 4, borderRadius: 32 },
  tab: { minWidth: 96, minHeight: 58, paddingHorizontal: 16, paddingVertical: 6, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
});
