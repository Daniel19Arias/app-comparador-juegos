import { useRef, type ComponentProps } from 'react';
import { Animated, Pressable } from 'react-native';
import { APPLE, useReducedMotion } from '../theme/tokens';

/** Pressable que «rebota» al pulsarlo (resorte, como los botones de iOS). Fuera del estilo Apple es un Pressable normal. */
export function PressableScale({ scaleTo = 0.96, onPressIn, onPressOut, ...props }: ComponentProps<typeof Pressable> & { scaleTo?: number }) {
  const v = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  if (!APPLE || reduced) return <Pressable {...props} onPressIn={onPressIn} onPressOut={onPressOut} />;
  const to = (value: number) => Animated.spring(v, { toValue: value, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  return (
    <Animated.View style={{ transform: [{ scale: v }] }}>
      <Pressable
        {...props}
        onPressIn={(e) => { to(scaleTo); onPressIn?.(e); }}
        onPressOut={(e) => { to(1); onPressOut?.(e); }}
      />
    </Animated.View>
  );
}
