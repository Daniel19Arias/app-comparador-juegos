import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { ANDROID, APPLE, useReducedMotion } from '../theme/tokens';

/** Número que sube desde 0 hasta `value` al montarse (solo iPhone); fuera de él devuelve `value` tal cual. */
export function useCountUp(value: number, duration = 700): number {
  const reduced = useReducedMotion();
  const on = APPLE && !ANDROID && !reduced;
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(on ? 0 : value);
  useEffect(() => {
    if (!on) { setShown(value); return; }
    const id = v.addListener(({ value: x }) => setShown(x));
    v.setValue(0);
    Animated.timing(v, { toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => setShown(value));
    return () => v.removeListener(id);
  }, [value, duration, on, v]);
  return shown;
}
