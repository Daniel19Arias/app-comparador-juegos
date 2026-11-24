import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, type PressableStateCallbackType } from 'react-native';
import { useTheme, fonts, fontSize, focusRing } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';
import { useGrid } from './useGrid';
import type { StoreId } from '../stores/types';

export const SUGGESTED_SEARCHES = ['Elden Ring', 'Hades', 'The Witcher', 'FIFA'];
const COMPARED: StoreId[] = ['steam', 'epic', 'gog', 'xbox'];

type PressState = PressableStateCallbackType & { hovered?: boolean };

function Tile({ q, width, onPick }: { q: string; width: number; onPick: (q: string) => void }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      onPress={() => onPick(q)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={`Buscar ${q}`}
      style={(st: PressState) => [
        s.tile,
        {
          width,
          backgroundColor: colors.surfaceAlt,
          borderColor: st.hovered || st.pressed ? colors.focus : colors.border,
          borderRadius: radius.plate,
        },
        focusRing(colors.focus, focused),
      ]}
    >
      <Text style={[s.tileText, { color: colors.text, fontFamily: fonts.display }]}>{q}</Text>
    </Pressable>
  );
}

/** Estado vacío inicial: titular grande, frase de apoyo, sugerencias en baldosas y tiendas comparadas. */
export function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  const { colors } = useTheme();
  const { width, inner, cellWidth } = useGrid();
  const wide = width >= 1024;
  const perRow = wide ? 4 : 2;
  const gap = wide ? 24 : 16;
  const tileWidth = wide ? cellWidth : Math.floor((inner - gap * (perRow - 1)) / perRow);
  return (
    <View style={s.wrap}>
      <Text
        accessibilityRole="header"
        style={[s.headline, { color: colors.text, fontFamily: fonts.display, fontSize: wide ? fontSize.xxl : fontSize.xl, lineHeight: wide ? 48 : 40 }]}
      >
        {'Compara el precio\nde cualquier juego'}
      </Text>
      <Text style={[s.support, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Escribe un título arriba y mira dónde sale más barato.
      </Text>
      <View style={[s.tiles, { gap }]}>
        {SUGGESTED_SEARCHES.map((q) => (
          <Tile key={q} q={q} width={tileWidth} onPick={onPick} />
        ))}
      </View>
      <View style={s.stores}>
        {COMPARED.map((id) => (
          <View key={id} style={s.store}>
            <View style={[s.dot, { backgroundColor: STORE_COLORS[id] }]} />
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>{STORE_NAMES[id]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Mensaje con botón opcional (sin resultados / error). */
export function StateMessage({
  text,
  detail,
  tone = 'muted',
  onRetry,
}: {
  text: string;
  detail?: string;
  tone?: 'muted' | 'danger';
  onRetry?: () => void;
}) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.msgWrap} accessibilityLiveRegion="polite">
      <Text style={[s.msg, { color: tone === 'danger' ? colors.danger : colors.text, fontFamily: fonts.display }]}>{text}</Text>
      {detail && <Text style={[s.detail, { color: colors.textMuted, fontFamily: fonts.body }]}>{detail}</Text>}
      {onRetry && (
        <Pressable
          onPress={onRetry}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityRole="button"
          accessibilityLabel="Reintentar"
          style={[s.retry, { borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, focused)]}
        >
          <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Reintentar</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingVertical: 32, gap: 24, alignItems: 'flex-start' },
  headline: { fontWeight: '700' },
  support: { fontSize: fontSize.md, marginTop: -8 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { height: 112, borderWidth: 1, padding: 16, justifyContent: 'flex-end' },
  tileText: { fontSize: fontSize.lg, fontWeight: '600' },
  stores: { flexDirection: 'row', flexWrap: 'wrap', gap: 24 },
  store: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  msgWrap: { paddingVertical: 32, gap: 8, alignItems: 'flex-start', maxWidth: 560 },
  msg: { fontSize: fontSize.lg, fontWeight: '600' },
  detail: { fontSize: fontSize.sm },
  retry: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center', borderWidth: 1, marginTop: 8 },
});
