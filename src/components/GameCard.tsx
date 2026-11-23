import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import type { GameResult } from '../services/compare';
import type { Offer } from '../stores/types';

const formatPrice = (o: Offer) =>
  o.price == null ? 'No disponible' : `${o.price.toFixed(2)} ${o.currency}`;

export function GameCard({ game }: { game: GameResult }) {
  return (
    <View style={s.card}>
      <Text style={s.title}>{game.title}</Text>
      {game.best && (
        <Text style={s.best}>
          Más barato: {formatPrice(game.best)} en {game.best.store}
        </Text>
      )}
      {game.offers.map((o) => (
        <Pressable
          key={`${o.store}-${o.storeGameId}`}
          style={[s.row, o === game.best && s.rowBest]}
          onPress={() => Linking.openURL(o.url)}
        >
          <Text style={s.store}>{o.store}</Text>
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
  store: { textTransform: 'capitalize', color: '#444' },
  price: { fontWeight: '600' },
});
