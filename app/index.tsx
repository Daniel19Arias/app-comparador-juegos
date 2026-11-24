import { useEffect, useRef, useState } from 'react';
import { View, TextInput, FlatList, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { compareGame, type CompareResult } from '../src/services/compare';
import { GameCard } from '../src/components/GameCard';
import { GameCardSkeleton } from '../src/components/GameCardSkeleton';
import { EmptyState, StateMessage } from '../src/components/EmptyState';
import { Brand, SearchIcon } from '../src/components/Brand';
import { useGrid, GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { useTheme, fonts, fontSize } from '../src/theme/tokens';

export default function Search() {
  const { colors, radius } = useTheme();
  const { width } = useWindowDimensions();
  const { numColumns, cellWidth, gap } = useGrid();
  const wide = width >= 640;
  const [inputFocused, setInputFocused] = useState(false);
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

  return (
    <View style={[s.c, { backgroundColor: colors.bg }]}>
      <View style={[s.header, { borderBottomColor: colors.border, backgroundColor: colors.bg }]}>
        <View style={[s.headerInner, wide && s.headerWide]}>
          <Brand />
          <View
            style={[
              s.inputWrap,
              { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.plate },
              wide && s.inputWide,
            ]}
          >
            <SearchIcon color={colors.textMuted} />
            <TextInput
              style={[s.input, { color: colors.text, fontFamily: fonts.body, outlineStyle: 'none' } as object]}
              placeholder="Buscar un juego"
              placeholderTextColor={colors.textMuted}
              value={q}
              onChangeText={setQ}
              onFocus={() => setInputFocused(true)}
              onBlur={() => setInputFocused(false)}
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
                style={s.clear}
              >
                <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>Borrar</Text>
              </Pressable>
            )}
            <View pointerEvents="none" style={[s.line, { backgroundColor: inputFocused ? colors.focus : 'transparent' }]} />
          </View>
        </View>
      </View>

      <View style={s.body}>
        {loading ? (
          <View style={s.inner}>
            <GameCardSkeleton count={numColumns * 2} />
          </View>
        ) : (
          <FlatList
            key={numColumns}
            numColumns={numColumns}
            columnWrapperStyle={numColumns > 1 ? { gap } : undefined}
            data={result?.games ?? []}
            keyExtractor={(g) => g.key}
            renderItem={({ item }) => (
              <View style={{ width: cellWidth, marginBottom: 32 }}>
                <GameCard game={item} />
              </View>
            )}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.inner}
            ListHeaderComponent={
              <View accessibilityLiveRegion="polite">
                {allFailed ? (
                  <StateMessage tone="danger" text="Ninguna tienda respondió" detail="Revisa tu conexión." onRetry={retry} />
                ) : error ? (
                  <StateMessage tone="danger" text={error} onRetry={retry} />
                ) : null}
                {result && result.failed.length > 0 && !allFailed && (
                  <Text style={[s.warn, { color: colors.textMuted, fontFamily: fonts.body }]}>
                    Sin respuesta de {result.failed.map((f) => f.name).join(', ')}
                  </Text>
                )}
              </View>
            }
            ListEmptyComponent={
              error || allFailed ? null : result ? (
                <StateMessage text="No se encontraron juegos" detail="Prueba con otro título o revisa la ortografía." />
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
  header: { borderBottomWidth: 1, paddingVertical: 16 },
  headerInner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', gap: 12, paddingHorizontal: GRID_PADDING },
  headerWide: { flexDirection: 'row', alignItems: 'center', gap: 32 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, paddingHorizontal: 16, overflow: 'hidden' },
  line: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 },
  inputWide: { flex: 1, maxWidth: 560 },
  input: { flex: 1, minWidth: 0, minHeight: 50, fontSize: fontSize.md },
  clear: { minHeight: 44, paddingLeft: 8, justifyContent: 'center' },
  body: { flex: 1 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingTop: 20 },
  list: { flex: 1 },
  warn: { fontSize: fontSize.sm, marginBottom: 16 },
});
