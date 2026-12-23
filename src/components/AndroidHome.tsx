import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { DISMISS_ON_DRAG } from '../lib/keyboard';
import { useTheme, fonts, fontSize } from '../theme/tokens';
import { GRID_MAX_WIDTH, GRID_PADDING } from './useGrid';
import { TAB_BAR_SPACE } from './GlassTabBar';
import { StoreBar } from './StoreBar';
import { QuickLinks } from './QuickLinks';
import { MyListStrip } from './MyListStrip';
import { DealsSection } from './DealsSection';
import { StateMessage } from './EmptyState';
import { FreeToday } from './FreeToday';
import { HomeHero } from './HomeHero';
import { PrimeSection } from './PrimeSection';
import { SalesSection } from './SalesSection';
import { ReleasesRows } from './ReleasesRows';
import { ForYouSection } from './ForYouSection';
import { TopSellersSection } from './TopSellersSection';
import type { ReactNode } from 'react';
import { useShowcase } from '../features/dealList';
import type { Deal } from '../features/deals';
import type { FreeGame } from '../features/freeGames';
import type { FreeStatus } from '../features/useStoredState';
import type { Favorite } from '../features/favorites';

type SectionId = 'banner' | 'hero' | 'free' | 'links' | 'forYou' | 'deals' | 'top' | 'prime' | 'sales' | 'releases' | 'footer';
const SECTIONS: SectionId[] = ['banner', 'hero', 'free', 'links', 'forYou', 'deals', 'top', 'prime', 'sales', 'releases', 'footer'];

/**
 * Inicio de Android: una lista VIRTUALIZADA de secciones. En el inicio común todas las secciones se montan de golpe
 * (siete bloques con sus peticiones y sus imágenes); aquí solo se montan las primeras y el resto según se hace scroll.
 */
export function AndroidHome({
  banner, onShowFavorites, onFocusSearch, deals, freeGames, freeStatus, onRetryFree, favorites, country, refreshing, onRefresh, dealsFailed = false, onRetryDeals,
}: {
  banner: ReactNode;
  onShowFavorites: () => void;
  onFocusSearch?: () => void;
  freeStatus?: FreeStatus;
  onRetryFree?: () => void;
  deals: Deal[] | null;
  dealsFailed?: boolean;
  onRetryDeals?: () => void;
  freeGames: FreeGame[];
  favorites: Favorite[];
  country: string;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { colors } = useTheme();
  const showcase = useShowcase(deals);
  const render = (id: SectionId): ReactNode => {
    switch (id) {
      case 'banner': return banner;
      case 'forYou': return <ForYouSection deals={deals} favorites={favorites} />;
      case 'deals': return dealsFailed ? <StateMessage text="No hemos podido cargar las ofertas" detail="Comprueba tu conexión e inténtalo de nuevo." onRetry={onRetryDeals} icon={{ symbol: 'wifi.slash', glyph: '!' }} /> : <DealsSection deals={showcase} />;
      case 'hero': return <HomeHero deals={deals} onSearch={onFocusSearch ?? (() => {})} />;
      case 'free': return <FreeToday games={freeGames} status={freeStatus} onRetry={onRetryFree} />;
      case 'links': return <View style={s.links}><StoreBar /><QuickLinks /><MyListStrip count={favorites.length} onOpen={onShowFavorites} /></View>;
      case 'top': return <TopSellersSection country={country} />;
      case 'prime': return <PrimeSection />;
      case 'sales': return <SalesSection />;
      case 'releases': return <ReleasesRows />;
      case 'footer':
        return <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 }}>Precios orientativos. Al comprar, manda el precio de la tienda.</Text>;
    }
  };
  return (
    <FlatList
      data={banner ? SECTIONS : SECTIONS.slice(1)}
      keyExtractor={(id) => id}
      renderItem={({ item }) => <View style={s.section}>{render(item)}</View>}
      initialNumToRender={2}
      maxToRenderPerBatch={1}
      updateCellsBatchingPeriod={90}
      windowSize={3}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={DISMISS_ON_DRAG}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} />}
      contentContainerStyle={s.inner}
      style={s.list}
    />
  );
}

const s = StyleSheet.create({
  list: { flex: 1 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingTop: 12, paddingBottom: GRID_PADDING + TAB_BAR_SPACE },
  links: { gap: 12 },
  section: { marginBottom: 24 },
});
