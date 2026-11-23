import { useState } from 'react';
import { View, TextInput, FlatList, Text, Pressable, ActivityIndicator, StyleSheet, Linking } from 'react-native';
import { compareGame } from '../src/services/compare';
import type { Offer } from '../src/stores/types';

export default function Search() {
  const [q, setQ] = useState('');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);

  async function run() {
    if (!q.trim()) return;
    setLoading(true);
    setOffers(await compareGame(q.trim()));
    setLoading(false);
  }

  return (
    <View style={s.c}>
      <TextInput style={s.input} placeholder="Buscar juego…" value={q} onChangeText={setQ} onSubmitEditing={run} returnKeyType="search" />
      {loading && <ActivityIndicator />}
      <FlatList
        data={offers}
        keyExtractor={(o) => `${o.store}-${o.storeGameId}`}
        renderItem={({ item }) => (
          <Pressable style={s.row} onPress={() => Linking.openURL(item.url)}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{item.gameTitle}</Text>
              <Text style={s.store}>{item.store}</Text>
            </View>
            <Text style={s.price}>{item.price == null ? '—' : `${item.price.toFixed(2)} ${item.currency}`}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, padding: 16 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12, marginBottom: 12 },
  row: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { fontWeight: '600' },
  store: { color: '#666', textTransform: 'capitalize' },
  price: { fontWeight: '700' },
});
