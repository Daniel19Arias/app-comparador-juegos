import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { CoverArt } from './CoverArt';
import { useTheme, fonts } from '../theme/tokens';
import { tapLight } from '../lib/haptics';

export const ROW_THUMB_W = 96;

/**
 * Fila al estilo App Store: miniatura redondeada, título, una línea de detalle y a la derecha
 * un botón-cápsula con el precio (o «Gratis»). Los separadores empiezan tras la miniatura.
 */
export function StoreRow({
  uri, title, subtitle, action, badge, onPress, onLongPress, label, last = false, trailing, thumb, wholeTitle = false,
}: {
  uri?: string | null;
  title: string;
  subtitle?: string;
  /** Texto de la cápsula: precio o «Gratis». */
  action?: string | null;
  /** Descuento, p. ej. «-29%»: pastilla amarilla pequeña bajo la cápsula. */
  badge?: string | null;
  onPress?: () => void;
  onLongPress?: () => void;
  label: string;
  last?: boolean;
  trailing?: React.ReactNode;
  /** Sustituye a la miniatura (p. ej. un calendario con la fecha de salida). */
  thumb?: React.ReactNode;
  /** El título se escribe entero aunque ocupe más de dos líneas. */
  wholeTitle?: boolean;
}) {
  const { colors } = useTheme();
  // En pantallas muy estrechas (320-380 px) una miniatura más pequeña deja sitio al título y al precio.
  const narrow = useWindowDimensions().width < 380;
  const body = (
    <>
      {thumb ?? (
        <View style={[s.thumb, narrow && { width: 64, height: 40 }, { backgroundColor: colors.surfaceAlt }]}>
          <CoverArt uri={uri} title={title} size="sm" />
        </View>
      )}
      <View style={[s.main, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}>
        <View style={s.info}>
          <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={wholeTitle ? undefined : 2}>{title}</Text>
          {!!subtitle && <Text style={[s.sub, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={2}>{subtitle}</Text>}
        </View>
        {action != null && (
          <View style={s.actionCol}>
            <View style={[s.capsule, { backgroundColor: colors.surfaceAlt }]}>
              <Text style={[s.capsuleText, { color: colors.focus, fontFamily: fonts.body }]}>{action}</Text>
            </View>
            {!!badge && (
              <View style={[s.badge, { backgroundColor: colors.signal }]}>
                <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: 11, fontWeight: '800' }}>{badge}</Text>
              </View>
            )}
          </View>
        )}
        {trailing}
      </View>
    </>
  );
  if (!onPress) return <View style={s.row}>{body}</View>;
  return (
    <Pressable
      onPress={() => { tapLight(); onPress(); }}
      onLongPress={onLongPress}
      accessibilityRole="link"
      accessibilityLabel={label}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
    >
      {body}
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' },
  thumb: { width: ROW_THUMB_W, height: 54, borderRadius: 10, overflow: 'hidden' },
  main: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  info: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: 16, fontWeight: '600', lineHeight: 21 },
  sub: { fontSize: 13, lineHeight: 18 },
  actionCol: { alignItems: 'center', gap: 4 },
  capsule: { minWidth: 72, minHeight: 32, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  capsuleText: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  badge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4 },
});
