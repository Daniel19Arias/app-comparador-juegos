import { pctText } from '../features/pct';
import { dealFichaKey, gameKeyer } from '../features/dealVariants';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { StoreRow } from './StoreRow';
import { SectionHeader } from './SectionHeader';
import { dealStores, groupDeals, type Deal } from '../features/deals';
import type { Favorite } from '../features/favorites';
import { formatMoney, spokenBestPrice } from '../features/money';
import { STORE_NAMES } from '../theme/stores';

/** «De tus favoritos» (iPhone): las ofertas del día que coinciden con juegos que has guardado. Sin coincidencias, no se muestra. */
export function ForYouSection({ deals, favorites }: { deals: Deal[] | null; favorites: Favorite[] }) {
  const router = useRouter();
  if (!deals?.length || !favorites.length) return null;
  const keyOf = gameKeyer([...deals.map((d) => d.title), ...favorites.map((f) => f.key)]);
  const keys = new Set(favorites.map((f) => keyOf(f.key)));
  const mine = groupDeals(deals).filter((d) => keys.has(keyOf(d.title))).slice(0, 4);
  if (!mine.length) return null;
  return (
    <View style={{ width: '100%', gap: 12 }}>
      <SectionHeader title="De tus favoritos" />
      <View>
        {mine.map((d, i) => (
          <StoreRow
            key={d.key}
            uri={d.imageUrl}
            title={d.title}
            subtitle={dealStores(d)}
            action={formatMoney(d.price, d.currency)}
            badge={pctText(d.discountPct)}
            onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(d.title) } })}
            label={`${d.title}, de tus favoritos. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`}
            last={i === mine.length - 1}
          />
        ))}
      </View>
    </View>
  );
}
