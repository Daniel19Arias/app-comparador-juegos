import { useEffect, useRef, useState } from 'react';
import { View, TextInput, FlatList, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { compareGame, type CompareResult } from '../src/services/compare';
import { GameCard } from '../src/components/GameCard';

export default function Search() {
  const [q, setQ] = useState('');
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Búsqueda mientras se escribe: espera a que el usuario deje de teclear (debounce) y descarta
  // respuestas de búsquedas antiguas para que un resultado lento no pise a uno más reciente.
  const DEBOUNCE_MS = 400;
  const MIN_CHARS = 2;
  const requestId = useRef(0);

  async function run(query: string) {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await compareGame(query);
      if (id === requestId.current) setResult(res);
    } catch {
      if (id === requestId.current) {
        setResult(null);
        setError('No se pudo completar la búsqueda. Inténtalo de nuevo.');
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  useEffect(() => {
    const query = q.trim();
    if (query.length < MIN_CHARS) {
      requestId.current++; // invalida cualquier búsqueda en curso
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }
    const t = setTimeout(() => run(query), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  const allFailed = result && result.games.length === 0 && result.failed.length > 0;

  return (
    <View style={s.c}>
      <TextInput
        style={s.input}
        placeholder="Buscar juego…"
        value={q}
        onChangeText={setQ}
        onSubmitEditing={() => q.trim().length >= MIN_CHARS && run(q.trim())}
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
