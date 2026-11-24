import { useEffect, useRef, useState } from 'react';
import { View, TextInput, FlatList, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { compareGame, type CompareResult } from '../src/services/compare';
import { GameCard } from '../src/components/GameCard';
import { GameCardSkeleton } from '../src/components/GameCardSkeleton';
import { EmptyState, StateMessage } from '../src/components/EmptyState';
import { useTheme } from '../src/theme/tokens';

export default function Search() {
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const numColumns = width >= 1024 ? 3 : width >= 640 ? 2 : 1;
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
  const trimmed = q.trim();
  const retry = () => run(trimmed);
  const showSkeleton = loading;

  return (
    <View style={[s.c, { backgroundColor: colors.bg }]}>
      <View style={[s.inner, { padding: spacing.lg }]}>
        <View
          style={[
            s.inputWrap,
            { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md },
          ]}
        >
          <TextInput
            style={[s.input, { color: colors.text }]}
            placeholder="Buscar juego…"
            placeholderTextColor={colors.textMuted}
            value={q}
            onChangeText={setQ}
            onSubmitEditing={() => trimmed.length >= MIN_CHARS && run(trimmed)}
            returnKeyType="search"
            accessibilityLabel="Buscar juego"
            autoCorrect={false}
          />
          {q.length > 0 && (
            <Pressable
              onPress={() => setQ('')}
              accessibilityRole="button"
              accessibilityLabel="Borrar búsqueda"
              hitSlop={8}
              style={s.clear}
            >
              <Text style={{ color: colors.textMuted, fontSize: 18 }}>✕</Text>
            </Pressable>
          )}
        </View>

        {allFailed ? (
          <StateMessage tone="danger" text="Ninguna tienda respondió. Revisa tu conexión." onRetry={retry} />
        ) : error ? (
          <StateMessage tone="danger" text={error} onRetry={retry} />
        ) : null}

        {result && result.failed.length > 0 && !allFailed && (
          <Text style={[s.warn, { color: colors.warn }]} accessibilityLiveRegion="polite">
            ⚠ Sin respuesta de: {result.failed.map((f) => f.name).join(', ')}
          </Text>
        )}

        {showSkeleton ? (
          <GameCardSkeleton />
        ) : (
          <FlatList
            key={numColumns}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? { gap: spacing.md } : undefined}
            data={result?.games ?? []}
            keyExtractor={(g) => g.key}
            renderItem={({ item }) => (
              <View style={s.cell}>
                <GameCard game={item} />
              </View>
            )}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              loading || error || allFailed ? null : result ? (
                <StateMessage text="No se encontraron juegos." />
              ) : (
                <EmptyState onPick={setQ} />
              )
            }
            style={s.list}
          />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  c: { flex: 1 },
  inner: { flex: 1, width: '100%', maxWidth: 1120, alignSelf: 'center' },
  inputWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, marginBottom: 12, paddingHorizontal: 12 },
  input: { flex: 1, minHeight: 48, fontSize: 16 },
  clear: { minWidth: 32, minHeight: 32, alignItems: 'center', justifyContent: 'center' },
  list: { flex: 1 },
  cell: { flex: 1 },
  warn: { marginBottom: 8, fontWeight: '600' },
});
