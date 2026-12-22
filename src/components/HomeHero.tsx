import { Linking, Pressable, StyleSheet, Text, View, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { latestSeen, type Deal } from '../features/deals';
import { updatedText } from '../features/freshness';
import { GITHUB_URL } from '../features/share';
import { useTheme, fonts, fontSize, APPLE } from '../theme/tokens';

/**
 * Cabecera del inicio (interfaz de app): qué es Gangazo en una frase y dos botones claros. El sello de frescura sale de la
 * última revisión REAL de precios (`last_seen_at` de las ofertas); sin dato, no se pinta. En web, enlace a la descarga de la app.
 */
export function HomeHero({ deals, onSearch }: { deals: Deal[] | null; onSearch: () => void }) {
  const { colors, radius } = useTheme();
  const router = useRouter();
  const stamp = updatedText(latestSeen(deals), Date.now(), 'Precios revisados');
  const r = APPLE ? 999 : radius.row;
  return (
    <View style={s.wrap}>
      <Text accessibilityRole="header" aria-level={2} style={[s.h, { color: colors.text, fontFamily: fonts.display }]}>Compara precios y caza el gratis de hoy</Text>
      <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Busca cualquier juego y mira su precio en Steam, Epic, GOG, Xbox, PlayStation y Nintendo. Sin cuenta y sin anuncios.</Text>
      <View style={s.btns}>
        <Pressable onPress={() => router.push('/gratis')} accessibilityRole="button" accessibilityLabel="Ver gratis de hoy" style={[s.btn, { backgroundColor: colors.focus, borderRadius: r }]}>
          <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Ver gratis de hoy</Text>
        </Pressable>
        <Pressable onPress={onSearch} accessibilityRole="button" accessibilityLabel="Buscar mi juego" style={[s.btn, { backgroundColor: colors.surface, borderRadius: r }]}>
          <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Buscar mi juego</Text>
        </Pressable>
      </View>
      {stamp && <Text style={[s.stamp, { color: colors.textMuted, fontFamily: fonts.body }]}>{stamp}</Text>}
      {Platform.OS === 'web' && (
        <Pressable onPress={() => { void Linking.openURL(GITHUB_URL); }} accessibilityRole="link" accessibilityLabel="Instalar la app para Android y iPhone" style={s.install}>
          <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Instalar la app (Android y iPhone) ↗</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { width: '100%', gap: 10 },
  h: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
  p: { fontSize: fontSize.md, lineHeight: 22 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  btn: { minHeight: 48, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  stamp: { fontSize: fontSize.xs, lineHeight: 18 },
  install: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
