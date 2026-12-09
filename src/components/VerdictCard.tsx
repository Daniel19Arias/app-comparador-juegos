import { StyleSheet, Text, View } from 'react-native';
import type { SFSymbol } from 'expo-symbols';
import { Icon } from './Icon';
import type { Verdict, VerdictTone } from '../features/verdict';
import { APPLE, fonts, fontSize, useDepth, useTheme } from '../theme/tokens';

const TONE: Record<VerdictTone, { symbol: SFSymbol; glyph: string; color: string }> = {
  buy: { symbol: 'checkmark.seal.fill', glyph: '✓', color: '#30D158' },
  ok: { symbol: 'hand.thumbsup.fill', glyph: '👍', color: '#0A84FF' },
  wait: { symbol: 'hourglass', glyph: '⏳', color: '#FF9F0A' },
  unknown: { symbol: 'questionmark.circle.fill', glyph: '?', color: '#8E8E93' },
};

/** «¿Merece la pena ahora?»: veredicto en una frase bajo el título de la ficha. */
export function VerdictCard({ verdict }: { verdict: Verdict }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const t = TONE[verdict.tone];
  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={`${verdict.title}. ${verdict.text}`}
      style={[s.box, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.plate, borderWidth: APPLE ? 0 : 1 }, APPLE && depth.card]}
    >
      <View style={[s.dot, { backgroundColor: t.color }]}>
        <Icon symbol={t.symbol} glyph={t.glyph} size={20} color="#FFFFFF" />
      </View>
      <View style={s.body}>
        <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.md, fontWeight: '800', letterSpacing: APPLE ? -0.3 : 0 }}>{verdict.title}</Text>
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20, marginTop: 2 }}>{verdict.text}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, marginTop: 16 },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, minWidth: 0 },
});
