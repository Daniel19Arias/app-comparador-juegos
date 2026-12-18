import { Linking, StyleSheet, Text, View } from 'react-native';
import { useMemo } from 'react';
import salesJson from '../../data/sales.json';
import { parseSales, saleRange } from '../features/sales';
import { PressableScale } from './PressableScale';
import { Icon } from './Icon';
import { appleTitle } from './SectionHeader';
import { APPLE, fonts, fontSize, useDepth, useTheme } from '../theme/tokens';

/** «Rebajas de Steam»: eventos oficiales vigentes o que empiezan pronto (lista en data/sales.json). Sin eventos, no se muestra. */
export function SalesSection() {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const events = useMemo(() => parseSales(salesJson, Date.now()), []);
  if (events.length === 0) return null;
  return (
    <View style={s.block}>
      <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.text, fontFamily: fonts.display }, APPLE && appleTitle]}>Rebajas de Steam</Text>
      <View style={[s.card, { backgroundColor: colors.surface, borderRadius: radius.plate, borderColor: colors.border, borderWidth: APPLE ? 0 : 1 }, APPLE && depth.card]}>
        {events.map((e, i) => {
          const body = (
            <>
              <View style={[s.dot, { backgroundColor: e.active ? colors.signal : colors.surfaceAlt }]}>
                <Icon symbol={e.kind === 'fest' ? 'gamecontroller.fill' : 'tag.fill'} glyph={e.kind === 'fest' ? '🎮' : '%'} size={16} color={e.active ? colors.onSignal : colors.textMuted} />
              </View>
              <View style={s.text}>
                <Text numberOfLines={2} style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>{e.title}</Text>
                <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, marginTop: 2 }}>{saleRange(e)}</Text>
              </View>
              <Text style={{ color: e.active ? colors.text : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: e.active ? '800' : '500', textAlign: 'right', maxWidth: 110 }}>{e.status}</Text>
            </>
          );
          const rowStyle = [s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }];
          return e.url ? (
            <PressableScale key={e.title} onPress={() => Linking.openURL(e.url as string)} accessibilityRole="link" accessibilityLabel={`${e.title}, ${saleRange(e)}. ${e.status}. Abre Steam`} scaleTo={0.98} style={rowStyle}>
              {body}
            </PressableScale>
          ) : (
            <View key={e.title} style={rowStyle} accessible accessibilityLabel={`${e.title}, ${saleRange(e)}. ${e.status}`}>{body}</View>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  title: { fontSize: fontSize.lg, fontWeight: '600' },
  card: { width: '100%', overflow: 'hidden' },
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  dot: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
});
