import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { StoreRow } from './StoreRow';
import { SectionHeader } from './SectionHeader';
import { fetchTopSellers } from '../services/topSellers';
import type { TopSeller } from '../features/topSellers';
import { formatMoney } from '../features/money';
import { normalizeTitle } from '../services/grouping';

/** «Más vendidos» (iPhone): top de Steam en tu país. Sin datos no se muestra. Tocar abre la ficha para comparar tiendas. */
export function TopSellersSection({ country }: { country: string }) {
  const router = useRouter();
  const [items, setItems] = useState<TopSeller[]>([]);
  useEffect(() => {
    const ctrl = new AbortController();
    void fetchTopSellers(country, ctrl.signal).then((r) => { if (!ctrl.signal.aborted) setItems(r.slice(0, 5)); });
    return () => ctrl.abort();
  }, [country]);
  if (items.length === 0) return null;
  return (
    <View style={{ width: '100%', gap: 12 }}>
      <SectionHeader title="Más vendidos" />
      <View>
        {items.map((g, i) => (
          <StoreRow
            key={g.id}
            uri={g.imageUrl}
            title={g.title}
            subtitle={`Nº ${i + 1} en Steam`}
            action={g.price != null ? formatMoney(g.price, g.currency) : 'Gratis'}
            badge={g.discountPct > 0 ? `-${g.discountPct}%` : null}
            onPress={() => router.push({ pathname: '/juego/[key]', params: { key: normalizeTitle(g.title) } })}
            label={`${g.title}, número ${i + 1} en Steam. Abrir ficha`}
            last={i === items.length - 1}
          />
        ))}
      </View>
    </View>
  );
}
