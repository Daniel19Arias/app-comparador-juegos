import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../theme/tokens';

export const SUGGESTED_SEARCHES = ['Elden Ring', 'Hades', 'The Witcher', 'FIFA'];

/** Estado vacío inicial con búsquedas sugeridas. */
export function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  const { colors, radius } = useTheme();
  return (
    <View style={s.wrap}>
      <Text style={s.icon} accessibilityElementsHidden importantForAccessibility="no">🎮</Text>
      <Text style={[s.title, { color: colors.text }]}>Compara precios en 4 tiendas</Text>
      <Text style={[s.sub, { color: colors.textMuted }]}>Prueba con una de estas búsquedas:</Text>
      <View style={s.chips}>
        {SUGGESTED_SEARCHES.map((q) => (
          <Pressable
            key={q}
            onPress={() => onPick(q)}
            accessibilityRole="button"
            accessibilityLabel={`Buscar ${q}`}
            style={({ pressed }) => [
              s.chip,
              { borderColor: colors.border, borderRadius: radius.sm, backgroundColor: pressed ? colors.surfaceAlt : colors.surface },
            ]}
          >
            <Text style={{ color: colors.primary, fontWeight: '600' }}>{q}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** Mensaje con botón opcional (sin resultados / error). */
export function StateMessage({
  text,
  tone = 'muted',
  onRetry,
}: {
  text: string;
  tone?: 'muted' | 'danger';
  onRetry?: () => void;
}) {
  const { colors, radius } = useTheme();
  return (
    <View style={s.wrap} accessibilityLiveRegion="polite">
      <Text style={[s.msg, { color: tone === 'danger' ? colors.danger : colors.textMuted }]}>{text}</Text>
      {onRetry && (
        <Pressable
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="Reintentar"
          style={[s.retry, { backgroundColor: colors.primary, borderRadius: radius.sm }]}
        >
          <Text style={s.retryText}>Reintentar</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 32, gap: 12 },
  icon: { fontSize: 44 },
  title: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  sub: { fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderWidth: 1 },
  msg: { fontSize: 15, textAlign: 'center' },
  retry: { minHeight: 44, paddingHorizontal: 20, justifyContent: 'center' },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
