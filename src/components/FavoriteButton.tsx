import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View, type PressableStateCallbackType } from 'react-native';
import { APPLE, useReducedMotion, useTheme, focusRing, focusVisible } from '../theme/tokens';
import { tapLight } from '../lib/haptics';

type PressState = PressableStateCallbackType & { hovered?: boolean };

/** Atributos de accesibilidad de un botón conmutador: aria-pressed en web, selected en nativo. */
export function toggleProps(active: boolean): object {
  return Platform.OS === 'web' ? { 'aria-pressed': active } : { accessibilityState: { selected: active } };
}

/**
 * Marcador hecho con Views: rectángulo con una muesca en V abajo.
 * `notch` debe ser el color del fondo sobre el que se pinta, porque la muesca es un cuadrado
 * girado de ese color (en nativo no hay clip-path).
 */
export function BookmarkIcon({ color, notch, filled }: { color: string; notch: string; filled: boolean }) {
  return (
    <View style={s.icon} accessibilityElementsHidden importantForAccessibility="no" pointerEvents="none">
      <View style={[s.body, { borderColor: color, backgroundColor: filled ? color : 'transparent' }]} />
      <View
        style={[
          s.notch,
          { backgroundColor: notch, borderTopColor: filled ? notch : color, borderLeftColor: filled ? notch : color },
        ]}
      />
    </View>
  );
}

/** Botón de favorito (objetivo táctil 44 px). `notch` = color de fondo tras el icono. */
export function FavoriteButton({ active, onPress, notch }: { active: boolean; onPress: () => void; notch?: string }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const reduced = useReducedMotion();
  const pop = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!APPLE || !active || reduced) return;
    pop.setValue(0.5);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 18 }).start();
  }, [active, pop, reduced]);
  return (
    <Pressable
      onPress={() => { tapLight(); onPress(); }}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={active ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      {...toggleProps(active)}
      style={s.hit}
    >
      {(st: PressState) => (
        <Animated.View style={[s.box, focusRing(colors.focus, focused), APPLE && { transform: [{ scale: pop }] }]}>
          <BookmarkIcon
            color={active || st.hovered || st.pressed ? colors.text : colors.textMuted}
            notch={notch ?? colors.bg}
            filled={active}
          />
        </Animated.View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  hit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  box: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 4 },
  icon: { width: 14, height: 18, overflow: 'hidden' },
  body: { position: 'absolute', left: 0, top: 0, width: 14, height: 18, borderWidth: 2, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  notch: {
    position: 'absolute', left: 3.5, top: 14.5, width: 7, height: 7, borderTopWidth: 2, borderLeftWidth: 2,
    transform: [{ rotate: '45deg' }],
  },
});
