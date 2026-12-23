import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { homeStats } from '../features/homeStats';
import type { Deal } from '../features/deals';
import type { FreeGame } from '../features/freeGames';
import { fonts, useTheme } from '../theme/tokens';

/** Franja de cifras reales bajo el buscador (estilo producto serio): ofertas activas, mayor descuento, gratis y urgentes. */
export function HomeStats({ deals, freeGames }: { deals: Deal[] | null | undefined; freeGames: FreeGame[] }) {
  const { colors, radius } = useTheme();
  const stats = useMemo(() => homeStats(deals, freeGames, Date.now()), [deals, freeGames]);
  if (stats.length === 0) return null;
  return (
    <View style={[s.row, { backgroundColor: colors.surface, borderRadius: radius.plate }]} accessibilityRole="summary" accessibilityLabel={stats.map((x) => `${x.label}: ${x.value}`).join('. ')}>
      {stats.map((x, i) => (
        <View key={x.label} style={[s.cell, i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.border }]}>
          <Text style={[s.value, { color: x.hot ? '#FF9F0A' : colors.text, fontFamily: fonts.display }]}>{x.value}</Text>
          <Text style={[s.label, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={2}>{x.label}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', paddingVertical: 12 },
  cell: { flex: 1, paddingHorizontal: 10, gap: 2, justifyContent: 'center' },
  value: { fontSize: 22, fontWeight: '800' },
  label: { fontSize: 11, lineHeight: 14 },
});
