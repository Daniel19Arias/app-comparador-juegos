import { pctText } from '../features/pct';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { StoreRow } from './StoreRow';
import { latestSeen, type Deal } from '../features/deals';
import { updatedText } from '../features/freshness';
import { formatMoney, spokenBestPrice } from '../features/money';
import { fetchGameDeals } from '../services/deals';
import type { Offer } from '../stores/types';
import { STORE_NAMES } from '../theme/stores';
import { fonts, fontSize, useTheme } from '../theme/tokens';

/**
 * Contenido de «Otras versiones en oferta»: el mismo juego en otra plataforma o edición, cada una con su tienda, su
 * precio y su enlace. Se omite lo que ya sale en «Dónde comprarlo». Sin nada que añadir no pinta nada.
 */
export function useOtherVersions(title: string | undefined, country: string, offers: Offer[]): Deal[] {
  const [deals, setDeals] = useState<Deal[]>([]);
  useEffect(() => {
    setDeals([]);
    if (!title) return;
    const ctrl = new AbortController();
    fetchGameDeals(title, country, ctrl.signal).then((d) => {
      if (!ctrl.signal.aborted) setDeals(d);
    });
    return () => ctrl.abort();
  }, [title, country]);
  const listed = new Set(offers.map((o) => `${o.store}|${o.gameTitle.trim().toLowerCase()}`));
  return deals.filter((d) => !listed.has(d.key));
}

export function DealVersions({ versions }: { versions: Deal[] }) {
  const { colors } = useTheme();
  const seen = updatedText(latestSeen(versions), Date.now(), 'Precios revisados');
  return (
    <View>
      <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>
        El mismo juego en otra plataforma o edición. Comprueba qué incluye antes de comprar.{seen ? ` ${seen}.` : ''}
      </Text>
      {versions.map((d, i) => (
        <StoreRow
          key={d.key}
          uri={d.imageUrl}
          title={d.title}
          subtitle={STORE_NAMES[d.store]}
          action={formatMoney(d.price, d.currency)}
          badge={pctText(d.discountPct)}
          onPress={() => { void Linking.openURL(d.url); }}
          label={`${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la tienda`}
          last={i === versions.length - 1}
        />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  note: { fontSize: fontSize.sm, lineHeight: 20, marginBottom: 4 },
});
