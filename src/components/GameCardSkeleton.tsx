import { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import { useTheme, useReducedMotion } from '../theme/tokens';

function Bar({ w, h, style }: { w: number | string; h: number; style?: object }) {
  const { colors } = useTheme();
  return <View style={[{ width: w as number, height: h, borderRadius: 6, backgroundColor: colors.surfaceAlt }, style]} />;
}

/** 3 tarjetas fantasma con pulso de opacidad (sin animación si reduceMotion). */
export function GameCardSkeleton({ count = 3 }: { count?: number }) {
  const { colors, radius, spacing } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(0.7);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.45, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, opacity]);

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Cargando resultados" accessibilityLiveRegion="polite">
      {Array.from({ length: count }, (_, i) => (
        <Animated.View
          key={i}
          style={[
            s.card,
            { opacity, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md },
          ]}
        >
          <View style={s.header}>
            <Bar w={56} h={72} style={{ borderRadius: radius.sm }} />
            <View style={{ flex: 1, gap: 10, justifyContent: 'center' }}>
              <Bar w="70%" h={16} />
              <Bar w={110} h={20} style={{ borderRadius: 999 }} />
            </View>
          </View>
          {[0, 1, 2].map((r) => (
            <View key={r} style={s.row}>
              <Bar w={80} h={22} />
              <Bar w={70} h={18} />
            </View>
          ))}
        </Animated.View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderWidth: 1, marginBottom: 12 },
  header: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
});
