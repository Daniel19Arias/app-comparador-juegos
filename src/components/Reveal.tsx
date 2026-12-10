import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, type StyleProp, type ViewStyle } from 'react-native';
import { APPLE, useReducedMotion } from '../theme/tokens';

/** Entrada suave (aparece y sube con resorte), escalonada por `index`. Fuera del estilo Apple no anima. */
export function Reveal({ index = 0, style, children }: { index?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(APPLE ? 0 : 1)).current;
  useEffect(() => {
    if (!APPLE) return;
    if (reduced) { v.setValue(1); return; }
    Animated.spring(v, { toValue: 1, delay: Math.min(index, 7) * 45, useNativeDriver: true, speed: 12, bounciness: 6 }).start();
  }, [v, index, reduced]);
  if (!APPLE) return <>{children}</>;
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}
