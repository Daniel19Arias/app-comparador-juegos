import { StyleSheet, Text, View } from 'react-native';
import { fonts, useTheme } from '../theme/tokens';

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

/** Fecha «AAAA-MM-DD» -> { mes abreviado, día }; null si no es una fecha válida. */
export function dateParts(iso: string | null): { month: string; day: string } | null {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  if (!m) return null;
  const mo = Number(m[2]);
  return mo >= 1 && mo <= 12 ? { month: MONTHS[mo - 1], day: String(Number(m[3])) } : null;
}

/** Miniatura en forma de hoja de calendario para lanzamientos sin portada (iPhone). */
export function DateTile({ iso, confirmed = true }: { iso: string | null; confirmed?: boolean }) {
  const { colors } = useTheme();
  const p = dateParts(iso);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no" style={[s.tile, { backgroundColor: colors.surfaceAlt }]}>
      <View style={[s.top, { backgroundColor: confirmed ? '#FF3B30' : colors.textMuted }]}>
        <Text style={[s.month, { fontFamily: fonts.body }]}>{p?.month ?? 'TBA'}</Text>
      </View>
      <Text style={[s.day, { color: colors.text, fontFamily: fonts.display }]}>{p?.day ?? '–'}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  tile: { width: 62, height: 62, borderRadius: 14, overflow: 'hidden', alignItems: 'center' },
  top: { width: '100%', paddingVertical: 3, alignItems: 'center' },
  month: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  day: { fontSize: 28, lineHeight: 34, fontWeight: '800' },
});
