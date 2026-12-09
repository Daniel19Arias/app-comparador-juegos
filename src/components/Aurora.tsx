import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { APPLE, useReducedMotion, useTheme } from '../theme/tokens';

/** Resplandor de color difuminado detrás de la cabecera (profundidad; solo iPhone). Va fijo, no se desplaza. */
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
const HEIGHT = 420;

export function Aurora() {
  const { isDark, colors } = useTheme();
  const reduced = useReducedMotion();
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!APPLE || reduced) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(drift, { toValue: 1, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(drift, { toValue: 0, duration: 9000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduced, drift]);
  if (!APPLE) return null;
  const dx = drift.interpolate({ inputRange: [0, 1], outputRange: [-30, 30] });
  const dy = drift.interpolate({ inputRange: [0, 1], outputRange: [20, -20] });
  const a = isDark ? 0.34 : 0.2;
  return (
    <View pointerEvents="none" style={s.wrap}>
      <Animated.View style={[s.blob, { left: -90, top: -140, backgroundColor: `rgba(10,132,255,${a})`, transform: [{ translateX: dx }, { translateY: dy }] }]} />
      <Animated.View style={[s.blob, { right: -120, top: -60, width: 280, height: 280, backgroundColor: `rgba(191,90,242,${a * 0.8})`, transform: [{ translateX: dy }, { translateY: dx }] }]} />
      <Animated.View style={[s.blob, { left: 90, top: 80, width: 220, height: 220, backgroundColor: `rgba(255,214,10,${a * 0.35})`, transform: [{ translateX: dx }, { translateY: dx }] }]} />
      <BlurView intensity={isDark ? 90 : 80} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      {/* Desvanecido real hacia el fondo (expo-linear-gradient). */}
      <LinearGradient pointerEvents="none" colors={[`rgba(${rgb(colors.bg)},0)`, `rgba(${rgb(colors.bg)},1)`]} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, height: HEIGHT, overflow: 'hidden' },
  blob: { position: 'absolute', width: 340, height: 340, borderRadius: 170 },
});
