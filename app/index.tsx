import { useState } from 'react';
import { View, TextInput, FlatList, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { compareGame, type CompareResult } from '../src/services/compare';
import { GameCard } from '../src/components/GameCard';

export default function Search() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    const query = q.trim();
    if (!query) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await compareGame(query));
    } catch {
      setResult(null);
      setError('No se pudo completar la búsqueda. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  const allFailed = result && result.games.length === 0 && result.failed.length > 0;

  return (
    <View style={s.c}>
      <TextInput
        style={s.input}
        placeholder="Buscar juego…"
        value={q}
        onChangeText={setQ}
        onSubmitEditing={run}
        returnKeyType="search"
      />
      {loading && <ActivityIndicator style={s.gap} />}
      {error && <Text style={s.error}>{error}</Text>}
      {allFailed && <Text style={s.error}>Ninguna tienda respondió. Revisa tu conexión.</Text>}
      {result && result.failed.length > 0 && !allFailed && (
        <Text style={s.warn}>Sin respuesta de: {result.failed.map((f) => f.name).join(', ')}</Text>
      )}
      {result && !loading && result.games.length === 0 && !allFailed && (
        <Text style={s.empty}>No se encontraron juegos.</Text>
      )}
      <FlatList
        data={result?.games ?? []}
        keyExtractor={(g) => g.key}
        renderItem={({ item }) => <GameCard game={item} />}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1, padding: 16 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 12, marginBottom: 12 },
  gap: { marginVertical: 8 },
  error: { color: '#b00020', marginVertical: 8 },
  warn: { color: '#8a6d00', marginBottom: 8 },
  empty: { color: '#666', textAlign: 'center', marginTop: 24 },
});
