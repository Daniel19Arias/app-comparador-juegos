import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { GRID_MAX_WIDTH, GRID_PADDING } from './useGrid';
import { activeSection, WEB_SECTIONS, type SectionKey } from '../features/webNav';
import { APPLE, fonts, fontSize, focusRing, focusVisible, useTheme } from '../theme/tokens';

/** Ancho a partir del cual la navegación pasa de barra inferior (móvil) a barra superior (ordenador). */
export const WEB_NAV_WIDE = 720;

/**
 * Navegación de la web entre sus pantallas (Inicio, Favoritos, Novedades, Ajustes), como la barra de pestañas de la app.
 * Móvil: barra inferior; ordenador: barra superior (`place` dice dónde se monta; en `app/_layout.tsx` hay una antes y otra después de las pantallas). Va dentro del flujo (no flota), así que no tapa contenido.
 * En la app nativa y en el estilo Apple de la web (`?ios=1`) no se pinta: allí está `GlassTabBar`.
 */
export function WebNav({ place }: { place: 'top' | 'bottom' }) {
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { fav } = useGlobalSearchParams<{ fav?: string }>();
  const { width } = useWindowDimensions();
  const [focused, setFocused] = useState<SectionKey | null>(null);
  if (Platform.OS !== 'web' || APPLE) return null;
  const wide = width >= WEB_NAV_WIDE;
  // El ordenador lleva la barra arriba y el móvil abajo: cada colocación solo se pinta cuando le toca.
  if ((place === 'top') !== wide) return null;
  const active = activeSection(pathname, fav);
  const go = (key: SectionKey) => {
    if (key === 'novedades') router.navigate('/novedades');
    else if (key === 'ajustes') router.navigate('/ajustes');
    else router.navigate({ pathname: '/', params: { fav: key === 'favoritos' ? '1' : '0' } });
  };
  return (
    <View
      role="navigation"
      aria-label="Secciones de Gangazo"
      style={[s.bar, { backgroundColor: colors.bg, borderColor: colors.border }, wide ? s.top : s.bottom]}
    >
      <View style={[s.row, wide && s.rowWide]}>
        {WEB_SECTIONS.map((t) => {
          const on = active === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => go(t.key)}
              onFocus={(e) => setFocused(focusVisible(e) ? t.key : null)}
              onBlur={() => setFocused(null)}
              accessibilityRole="link"
              aria-current={on ? 'page' : undefined}
              accessibilityLabel={t.label}
              style={[s.item, wide ? s.itemWide : s.itemNarrow, focusRing(colors.focus, focused === t.key)]}
            >
              <Text style={{ color: on ? colors.focus : colors.textMuted, fontSize: wide ? fontSize.sm : 18, lineHeight: wide ? 20 : 22 }} aria-hidden>{t.glyph}</Text>
              <Text
                style={{ color: on ? colors.text : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: on ? '800' : '600' }}
                numberOfLines={1}
              >
                {t.label}
              </Text>
              {on && <View style={[s.mark, { backgroundColor: colors.accentFill }, wide ? s.markTop : s.markBottom]} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { width: '100%', alignItems: 'center' },
  top: { borderBottomWidth: 1 },
  bottom: { borderTopWidth: 1 },
  row: { flexDirection: 'row', width: '100%', maxWidth: GRID_MAX_WIDTH, paddingHorizontal: GRID_PADDING },
  rowWide: { gap: 8 },
  item: { alignItems: 'center', justifyContent: 'center', minHeight: 48, position: 'relative' },
  itemNarrow: { flex: 1, paddingVertical: 6, gap: 2 },
  itemWide: { flexDirection: 'row', gap: 8, paddingHorizontal: 14 },
  mark: { position: 'absolute', height: 3, left: 8, right: 8 },
  markTop: { bottom: 0 },
  markBottom: { top: 0 },
});
