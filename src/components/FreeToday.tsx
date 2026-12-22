import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CoverArt } from './CoverArt';
import { ShareChannels } from './ShareChannels';
import { freeSubline } from '../features/freeGames';
import { freeShareParts } from '../features/shareLinks';
import type { FreeGame } from '../features/freeGames';
import type { FreeStatus } from '../features/useStoredState';
import { STORE_NAMES } from '../theme/stores';
import { useTheme, fonts, fontSize, APPLE } from '../theme/tokens';

const MAX = 3;

/**
 * «Gratis hoy»: lo que las tiendas regalan AHORA (vista `current_free_games`, solo juegos confirmados por la tienda).
 * Cada fila: portada, título, tienda, hasta cuándo (solo si la tienda da fecha), botón para canjear en la tienda y compartir.
 * No muestra precio habitual: el feed de gratis no lo trae y no se inventa. Sin juegos vigentes no pinta nada.
 */
export function FreeToday({ games, status = 'ready', onRetry, title = 'Gratis hoy', guide = true }: { games: FreeGame[]; status?: FreeStatus; onRetry?: () => void; title?: string; /** Enlace «Cómo canjear» (sobra en /gratis). */ guide?: boolean }) {
  const { colors, radius } = useTheme();
  const router = useRouter();
  if (status !== 'ready') {
    // Aún no sabemos si hay gratis: nunca se afirma que no hay.
    return (
      <View style={s.block} accessibilityLabel={title}>
        <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{title}</Text>
        <View style={[s.card, { backgroundColor: colors.surface, borderRadius: APPLE ? 16 : radius.plate }]}>
          <Text accessibilityLiveRegion="polite" style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body }]}>
            {status === 'loading' ? 'Comprobando el gratis de hoy…' : 'No hemos podido comprobar el gratis de hoy.'}
          </Text>
          {status === 'error' && onRetry && (
            <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel="Reintentar" style={[s.cta, { backgroundColor: colors.accentFill, borderRadius: APPLE ? 999 : radius.row }]}>
              <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Reintentar</Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }
  if (games.length === 0) return null;
  const now = Date.now();
  const shown = games.slice(0, MAX);
  return (
    <View style={s.block} accessibilityLabel={title}>
      <View style={s.head}>
        <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{title}</Text>
        {guide && (
          <Pressable onPress={() => router.push('/gratis')} accessibilityRole="link" accessibilityLabel="Ver todos los juegos gratis y cómo canjearlos" hitSlop={8}>
            <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Cómo canjear</Text>
          </Pressable>
        )}
      </View>
      {shown.map((g) => {
        const ends = freeSubline(g, now);
        const store = STORE_NAMES[g.store];
        return (
          <View key={g.key} style={[s.card, { backgroundColor: colors.surface, borderRadius: APPLE ? 16 : radius.plate }]}>
            <View style={s.top}>
              <View style={[s.thumb, { borderRadius: APPLE ? 12 : radius.cover, backgroundColor: colors.surfaceAlt }]}>
                <CoverArt uri={g.imageUrl} title={g.title} size="sm" />
              </View>
              <View style={s.info}>
                <Text style={[s.name, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>{g.title}</Text>
                <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={1}>{store} · Gratis</Text>
                {ends && <Text style={[s.sub, { color: colors.text, fontFamily: fonts.body, fontWeight: '600' }]}>{ends}</Text>}
              </View>
            </View>
            <Pressable
              onPress={() => { void Linking.openURL(g.url); }}
              accessibilityRole="link"
              accessibilityLabel={`Canjear ${g.title} gratis en ${store}`}
              style={[s.cta, { backgroundColor: colors.accentFill, borderRadius: APPLE ? 999 : radius.row }]}
            >
              <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Canjear en {store}</Text>
            </Pressable>
            <ShareChannels part={freeShareParts(g.title, g.store, g.endsAt, now, undefined, g)} label={g.title} />
          </View>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { fontSize: 22, fontWeight: '700' },
  card: { padding: 12, gap: 12 },
  top: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 96, aspectRatio: 460 / 215, overflow: 'hidden' },
  info: { flex: 1, gap: 2 },
  name: { fontSize: fontSize.md, fontWeight: '700', lineHeight: 22 },
  sub: { fontSize: fontSize.sm, lineHeight: 20 },
  cta: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});
