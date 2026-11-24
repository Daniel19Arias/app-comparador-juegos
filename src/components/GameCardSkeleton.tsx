import { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet } from 'react-native';
import { useTheme, useReducedMotion } from '../theme/tokens';
import { useGrid } from './useGrid';

/** Rejilla de tarjetas fantasma con la misma forma que GameCard; pulso simple, quieto si reduceMotion. */
export function GameCardSkeleton({ count = 8 }: { count?: number }) {
  const { colors, radius } = useTheme();
  const reduced = useReducedMotion();
  const { cellWidth, gap } = useGrid();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(0.7);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, opacity]);

  const block = { backgroundColor: colors.surfaceAlt };
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando resultados"
      accessibilityLiveRegion="polite"
      style={[s.grid, { opacity, gap, rowGap: 32 }]}
    >
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ width: cellWidth }}>
          <View style={[s.cover, block, { borderRadius: radius.cover }]} />
          <View style={s.title}>
            <View style={[block, { height: 14, width: '85%', borderRadius: radius.row }]} />
            <View style={[block, { height: 14, width: '55%', borderRadius: radius.row }]} />
          </View>
          <View style={[block, { height: 20, width: '70%', borderRadius: radius.row, marginTop: 12 }]} />
        </View>
      ))}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cover: { width: '100%', aspectRatio: 460 / 215 },
  title: { height: 44, marginTop: 8, justifyContent: 'center', gap: 8 },
});
