import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import type { GameResult } from '../services/compare';
import type { Offer, StoreId } from '../stores/types';

const formatPrice = (o: Offer) =>
  o.price == null ? 'No disponible' : `${o.price.toFixed(2)} ${o.currency}`;

const STORE_NAMES: Record<StoreId, string> = {
  steam: 'Steam',
  epic: 'Epic Games',
  gog: 'GOG',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  instantgaming: 'Instant Gaming',
  g2a: 'G2A',
};

export function GameCard({ game }: { game: GameResult }) {
  return (
    <View style={s.card}>
      <Text style={s.title}>{game.title}</Text>
      {game.best && (
        <Text style={s.best}>
          Más barato: {formatPrice(game.best)} en {STORE_NAMES[game.best.store]}
        </Text>
      )}
      {game.offers.map((o) => (
        <Pressable
          key={`${o.store}-${o.storeGameId}`}
          style={[s.row, o === game.best && s.rowBest]}
          onPress={() => Linking.openURL(o.url)}
        >
          <Text style={s.store}>{STORE_NAMES[o.store]}</Text>
          <Text style={s.price}>{formatPrice(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700' },
  best: { color: '#1a7f37', fontWeight: '700', marginVertical: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: 6, borderRadius: 6 },
  rowBest: { backgroundColor: '#e6f4ea' },
  store: { color: '#444' },
  price: { fontWeight: '600' },
});
