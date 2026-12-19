import { useRef, type ComponentProps } from 'react';
import { Animated, Platform, Pressable } from 'react-native';
import { ANDROID, IOS, useReducedMotion, useTheme } from '../theme/tokens';

/** Pressable que «rebota» al pulsarlo (resorte, como los botones de iOS). En Android da una onda (ripple); fuera de las apps es un Pressable normal. */
export function PressableScale({ scaleTo = 0.96, onPressIn, onPressOut, ...props }: ComponentProps<typeof Pressable> & { scaleTo?: number }) {
  const v = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  const { isDark } = useTheme();
  // Android: Material no rebota, da una onda al tocar.
  if (ANDROID) return <Pressable android_ripple={{ color: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.12)' }} {...props} onPressIn={onPressIn} onPressOut={onPressOut} />;
  if (!IOS || reduced) return <Pressable {...props} onPressIn={onPressIn} onPressOut={onPressOut} />;
  // Web con estilo app: al pasar el ratón la tarjeta se eleva un poco.
  const hover = (value: number) => { if (Platform.OS === 'web') Animated.timing(v, { toValue: value, duration: 140, useNativeDriver: true }).start(); };
  const to = (value: number) => Animated.spring(v, { toValue: value, useNativeDriver: true, speed: 40, bounciness: 8 }).start();
  return (
    <Animated.View style={{ transform: [{ scale: v }] }}>
      <Pressable
        {...props}
        {...(Platform.OS === 'web' ? { onHoverIn: () => hover(1.025), onHoverOut: () => hover(1) } : {})}
        onPressIn={(e) => { to(scaleTo); onPressIn?.(e); }}
        onPressOut={(e) => { to(1); onPressOut?.(e); }}
      />
    </Animated.View>
  );
}
