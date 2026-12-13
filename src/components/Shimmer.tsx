import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ANDROID, APPLE, useReducedMotion } from '../theme/tokens';

/** Brillo que barre un bloque fantasma de izquierda a derecha (esqueletos de carga). Solo iPhone; quieto con «reducir movimiento». */
export function Shimmer() {
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!APPLE || ANDROID || reduced || w === 0) return;
    x.setValue(0);
    const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1300, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [w, reduced, x]);
  if (!APPLE || ANDROID) return null; // Android: esqueleto quieto (menos trabajo por fotograma)
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Animated.View style={{ ...StyleSheet.absoluteFillObject, width: w, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-w, w] }) }] }}>
        <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}
