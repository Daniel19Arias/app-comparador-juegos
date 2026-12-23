import { useState } from 'react';
import { ACCOUNTS_ENABLED, FEEDBACK_ENABLED } from '../features/accountsConfig';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, APPLE } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';
import { useGrid } from './useGrid';
import { FavoritesGrid } from './FavoriteCard';
import { HomeStats } from './HomeStats';
import { QuickLinks } from './QuickLinks';
import { StoreBar } from './StoreBar';
import { DealsSection } from './DealsSection';
import { FreeGamesSection } from './FreeGamesSection';
import { FreeToday } from './FreeToday';
import { HomeHero } from './HomeHero';
import { MyListStrip } from './MyListStrip';
import { useRouter } from 'expo-router';
import { PushToggle } from './PushToggle';
import { ActionPill } from './ActionPill';
import { UpdateButton } from './UpdateButton';
import { Onboarding } from './Onboarding';
import { Reveal } from './Reveal';
import { Icon } from './Icon';
import type { SFSymbol } from 'expo-symbols';
import { PrimeSection } from './PrimeSection';
import { SalesSection } from './SalesSection';
import { ReleasesRows } from './ReleasesRows';
import { ForYouSection } from './ForYouSection';
import { TopSellersSection } from './TopSellersSection';
import type { FreeGame } from '../features/freeGames';
import type { FreeStatus } from '../features/useStoredState';
import type { Favorite } from '../features/favorites';
import { useShowcase } from '../features/dealList';
import type { Deal } from '../features/deals';
import type { StoreId } from '../stores/types';

const COMPARED: StoreId[] = ['steam', 'epic', 'gog', 'xbox', 'playstation', 'nintendo'];


/** Estado vacío inicial: titular, favoritos guardados (si hay), sugerencias en baldosas y tiendas comparadas. */
export function EmptyState({
  onPick, favorites, onRemoveFavorite, onShowFavorites, deals = [], freeGames = [], freeStatus = 'ready', onRetryFree, country = 'ES', dealsFailed = false, onRetryDeals, onFocusSearch,
}: {
  /** Enfoca el cuadro de búsqueda (botón «Buscar mi juego»). */
  onFocusSearch?: () => void;
  freeStatus?: FreeStatus;
  onRetryFree?: () => void;
  /** La petición de ofertas falló: se avisa con «Reintentar» en vez de dejar el inicio vacío. */
  dealsFailed?: boolean;
  onRetryDeals?: () => void;
  country?: string;
  onPick: (q: string) => void;
  favorites: Favorite[];
  onRemoveFavorite: (key: string) => void;
  onShowFavorites: () => void;
  /** Ofertas reales de Supabase; vacío = la sección no se muestra. */
  deals?: Deal[] | null;
  /** Juegos gratis vigentes; vacío = la sección no se muestra. */
  freeGames?: FreeGame[];
}) {
  const { colors, radius } = useTheme();
  const showcase = useShowcase(dealsFailed ? [] : deals);
  const { width, numColumns } = useGrid();
  const [focused, setFocused] = useState(false);
  const { height } = useWindowDimensions();
  const router = useRouter();
  const wide = width >= 1024;
  const shown = favorites.slice(0, numColumns * 2);
  return (
    <View style={[s.wrap, wide && s.wrapWide, width >= 640 && { minHeight: Math.max(0, height - 150) }]}>
      {!APPLE && <Text
        accessibilityRole="header"
        style={[s.headline, { color: colors.text, fontFamily: fonts.display, fontSize: wide ? fontSize.xxl : fontSize.xl, lineHeight: wide ? 48 : 40 }, APPLE && { letterSpacing: -0.9, fontWeight: '800', fontSize: 38, lineHeight: 44 }]}
      >
        ¿Qué juego buscas?
      </Text>}

      {!APPLE && (
        <View style={s.tagline}>
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md, lineHeight: 24 }}>
            Compara su precio en Steam, Epic, GOG, Xbox, PlayStation y Nintendo. Gratis y sin anuncios.
          </Text>
          <Pressable
            onPress={() => { router.push('/instalar'); }}
            accessibilityRole="link"
            accessibilityLabel="Instalar la app para Android y iPhone"
            style={s.installLink}
          >
            <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Instalar la app (Android y iPhone) ›</Text>
          </Pressable>
        </View>
      )}

      <Onboarding />

      {!APPLE && <View style={s.quick}>
        <ActionPill role="link" onPress={onShowFavorites} label="Importar biblioteca y lista de deseos" icon="⇩" symbol="square.and.arrow.down" />
        {!APPLE && <PushToggle />}
        {!APPLE && <UpdateButton />}
      </View>}

      {APPLE && <Reveal index={0} style={s.reveal}><HomeHero deals={deals} onSearch={onFocusSearch ?? (() => {})} /></Reveal>}

      {APPLE && <Reveal index={0} style={s.reveal}><FreeToday games={freeGames} status={freeStatus} onRetry={onRetryFree} /></Reveal>}

      {APPLE && <Reveal index={0} style={s.reveal}><StoreBar /><QuickLinks /></Reveal>}

      {APPLE && <Reveal index={1} style={s.reveal}><MyListStrip count={favorites.length} onOpen={onShowFavorites} /></Reveal>}

      {APPLE && <Reveal index={1} style={s.reveal}><ForYouSection deals={deals} favorites={favorites} /></Reveal>}

      {dealsFailed && <StateMessage text="No hemos podido cargar las ofertas" detail="Comprueba tu conexión e inténtalo de nuevo." onRetry={onRetryDeals} icon={{ symbol: 'wifi.slash', glyph: '!' }} />}
      <Reveal index={1} style={s.reveal}><DealsSection deals={showcase} /></Reveal>

      {APPLE && <Reveal index={1} style={s.reveal}><HomeStats deals={deals} freeGames={freeGames} /></Reveal>}

      {!APPLE && <Reveal index={2} style={s.reveal}><FreeGamesSection games={freeGames} /></Reveal>}

      {APPLE && <Reveal index={3} style={s.reveal}><TopSellersSection country={country} /></Reveal>}

      <Reveal index={3} style={s.reveal}><PrimeSection /></Reveal>

      <Reveal index={4} style={s.reveal}><SalesSection /></Reveal>

      <Reveal index={5} style={s.reveal}><ReleasesRows /></Reveal>

      {!APPLE && shown.length > 0 && (
        <View style={s.block}>
          <View style={s.sectionRow}>
            <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }]}>Tus favoritos</Text>
            {favorites.length > shown.length && (
              <Pressable
                onPress={onShowFavorites}
                onFocus={(e) => setFocused(focusVisible(e))}
                onBlur={() => setFocused(false)}
                accessibilityRole="link"
                accessibilityLabel={`Ver los ${favorites.length} favoritos`}
                style={[s.seeAll, { borderRadius: radius.row }, focusRing(colors.focus, focused)]}
              >
                <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Ver todos ({favorites.length})</Text>
              </Pressable>
            )}
          </View>
          <FavoritesGrid items={shown} onSearch={onPick} onRemove={onRemoveFavorite} />
        </View>
      )}

      {!APPLE && <View style={s.stores}>
        {COMPARED.map((id) => (
          <View key={id} style={s.store}>
            <View style={[s.dot, { backgroundColor: STORE_COLORS[id] }]} />
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>{STORE_NAMES[id]}</Text>
          </View>
        ))}
      </View>}

      <View style={s.footer}>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 }}>
          {APPLE ? 'Precios orientativos. Al comprar, manda el precio de la tienda.' : 'Comparador independiente de tiendas oficiales. Los precios son orientativos: al comprar, manda el de la tienda.'}
        </Text>
        {!APPLE && FEEDBACK_ENABLED && <Pressable onPress={() => router.push('/comentarios')} accessibilityRole="link" accessibilityLabel="Enviar comentarios" style={s.quickLink}>
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Comentarios y sugerencias</Text>
        </Pressable>}
        {!APPLE && ACCOUNTS_ENABLED && <Pressable onPress={() => router.push('/cuenta')} accessibilityRole="link" accessibilityLabel="Cuenta" style={s.quickLink}>
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Cuenta (sincronizar)</Text>
        </Pressable>}
        {!APPLE && <Pressable onPress={() => router.push('/legal')} accessibilityRole="link" accessibilityLabel="Aviso legal y privacidad" style={s.quickLink}>
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Aviso legal y privacidad</Text>
        </Pressable>}
      </View>
    </View>
  );
}

/** Mensaje con botón opcional (sin resultados / error). */
export function StateMessage({
  text,
  detail,
  tone = 'muted',
  onRetry,
  actionLabel = 'Reintentar',
  icon,
}: {
  icon?: { symbol: SFSymbol; glyph: string };
  text: string;
  detail?: string;
  tone?: 'muted' | 'danger';
  onRetry?: () => void;
  actionLabel?: string;
}) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.msgWrap} accessibilityLiveRegion="polite">
      {APPLE && icon && (
        <View style={[s.msgIcon, { backgroundColor: tone === 'danger' ? colors.danger : colors.surface }]}>
          <Icon symbol={icon.symbol} glyph={icon.glyph} size={30} color={tone === 'danger' ? '#FFFFFF' : colors.textMuted} />
        </View>
      )}
      <Text style={[s.msg, { color: tone === 'danger' ? colors.danger : colors.text, fontFamily: fonts.display }]}>{text}</Text>
      {detail && <Text style={[s.detail, { color: colors.textMuted, fontFamily: fonts.body }]}>{detail}</Text>}
      {onRetry && (
        <Pressable
          onPress={onRetry}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={[s.retry, { borderColor: colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, paddingHorizontal: 22, backgroundColor: colors.accentFill }, focusRing(colors.focus, focused)]}
        >
          <Text style={{ color: APPLE ? '#FFFFFF' : colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: APPLE ? '700' : '600' }}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  msgIcon: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  footer: { gap: 4, paddingTop: 16 },
  quick: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  quickLink: { minHeight: 44, justifyContent: 'center' },
  wrap: { paddingTop: 8, paddingBottom: 32, gap: APPLE ? 12 : 24, alignItems: 'flex-start', justifyContent: 'center' },
  wrapWide: { gap: 32, paddingBottom: 120 },
  block: { width: '100%', gap: 12 },
  // El envoltorio de la animación debe ocupar todo el ancho y conservar el espacio entre sus hijos (el padre alinea a flex-start).
  reveal: { width: '100%', gap: APPLE ? 12 : 24 },
  section: { fontSize: fontSize.sm },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  seeAll: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  headline: { fontWeight: '700' },
  tagline: { gap: 8 },
  installLink: { minHeight: 44, justifyContent: 'center' },
  stores: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  store: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  msgWrap: { paddingVertical: 32, gap: 8, alignItems: 'flex-start', maxWidth: 560 },
  msg: { fontSize: fontSize.lg, fontWeight: '600' },
  detail: { fontSize: fontSize.sm },
  retry: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1, marginTop: 8 },
});
