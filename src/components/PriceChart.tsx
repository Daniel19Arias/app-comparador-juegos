import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { formatMoney, spokenMoney } from '../features/money';
import { madridDate } from '../lib/tz';
import { APPLE, fonts, fontSize, useReducedMotion, useTheme } from '../theme/tokens';

const CHART_H = 132;

/** Gráfico en escalones: el precio se mantiene hasta el siguiente cambio. Eje desde cerca del mínimo para que se vea la bajada. */
export function PriceChart({ series, currency, checkedNow }: { series: { at: number; price: number }[]; currency: string; /** El precio de hoy se acaba de ver en las tiendas: la línea llega hasta hoy. */ checkedNow: boolean }) {
  const { colors } = useTheme();
  const max = Math.max(...series.map((p) => p.price));
  const min = Math.min(...series.map((p) => p.price));
  const last = series[series.length - 1];
  const drop = Math.round(((max - last.price) / max) * 100);
  const floor = min - (max - min) * 0.35;
  const y = (price: number) => Math.max(0.06, (price - floor) / (max - floor));
  // Ancho proporcional al tiempo que dura cada precio, con un mínimo para que los cambios seguidos se vean.
  const end = Math.max(Date.now(), last.at);
  const total = Math.max(end - series[0].at, 1);
  const weights = series.map((p, i) => Math.max(((series[i + 1]?.at ?? end) - p.at) / total, 0.1));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const date = (at: number) => madridDate(at, { day: 'numeric', month: 'short', year: 'numeric' });
  const endLabel = checkedNow ? 'hoy' : date(last.at);
  const label = { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontVariant: ['tabular-nums' as const] };
  return (
    <View
      accessible
      role="img"
      accessibilityLabel={`Historial del mejor precio, del ${date(series[0].at)} al ${checkedNow ? 'día de hoy' : date(last.at)}: de ${spokenMoney(series[0].price, currency)} a ${spokenMoney(last.price, currency)}, máximo ${spokenMoney(max, currency)}, mínimo ${spokenMoney(min, currency)}`}
      style={s.chartBox}
    >
      <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.xxl, lineHeight: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{formatMoney(last.price, currency)}</Text>
      {drop > 0 && (
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, marginBottom: 12 }}>
          {drop} % por debajo del máximo ({formatMoney(max, currency)})
        </Text>
      )}
      <View style={[s.chart, { height: CHART_H + 26 }]}>
        {series.map((p, i) => {
          const isMin = p.price === min;
          return (
            <View key={`${p.at}-${i}`} style={{ flex: weights[i], height: '100%', justifyContent: 'flex-end' }}>
              <GrowBar index={i} style={{ height: y(p.price) * CHART_H, backgroundColor: isMin ? colors.signal : colors.surfaceAlt, borderTopWidth: 3, borderTopColor: isMin ? colors.onSignal : colors.text, overflow: 'hidden', borderTopLeftRadius: APPLE ? 6 : 0, borderTopRightRadius: APPLE ? 6 : 0 }}>
                {APPLE && <LinearGradient pointerEvents="none" colors={isMin ? ['rgba(255,255,255,0.4)', 'rgba(120,70,0,0.2)'] : ['rgba(255,255,255,0.14)', 'rgba(0,0,0,0.25)']} style={StyleSheet.absoluteFill} />}
              </GrowBar>
              {(() => {
                const inside = weights[i] / wsum >= 0.2; // en tramos estrechos el precio va encima de la barra
                return (
                  <Text
                    style={{
                      position: 'absolute',
                      // El último tramo puede ser muy estrecho (el precio de hoy): su etiqueta crece hacia la izquierda.
                      ...(inside || i < series.length - 1 ? { left: inside ? 8 : 0 } : { right: 0 }), bottom: inside ? 8 : y(p.price) * CHART_H + 6,
                      color: inside && isMin ? colors.onSignal : colors.text, fontFamily: fonts.display, fontSize: fontSize.sm, fontWeight: '800',
                      fontVariant: ['tabular-nums'], ...(Platform.OS === 'web' ? ({ whiteSpace: 'nowrap' } as object) : {}),
                    }}
                  >
                    {formatMoney(p.price, currency)}
                  </Text>
                );
              })()}
            </View>
          );
        })}
      </View>
      <View style={s.axis}>
        <Text style={label}>{date(series[0].at)}</Text>
        <Text style={label}>{endLabel}</Text>
      </View>
    </View>
  );
}

/** Barra del gráfico que crece desde abajo al aparecer (solo iPhone), escalonada por `index`. */
function GrowBar({ index, style, children }: { index: number; style: object; children?: ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(APPLE ? 0 : 1)).current;
  useEffect(() => {
    if (!APPLE) return;
    if (reduced) { v.setValue(1); return; }
    Animated.spring(v, { toValue: 1, delay: 150 + Math.min(index, 8) * 70, useNativeDriver: true, speed: 9, bounciness: 7 }).start();
  }, [v, index, reduced]);
  if (!APPLE) return <View style={style}>{children}</View>;
  return <Animated.View style={[style, { transformOrigin: 'bottom', transform: [{ scaleY: v }] }]}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  chartBox: { paddingVertical: 4 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
});
