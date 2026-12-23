import { useEffect, useRef } from 'react';
import { Animated, Linking, StyleSheet, Text, View } from 'react-native';
import { Glass } from './Glass';
import { PressableScale } from './PressableScale';
import { tapLight } from '../lib/haptics';
import { formatMoney } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import type { Offer } from '../stores/types';
import { APPLE, fonts, fontSize, useReducedMotion, useTheme } from '../theme/tokens';

/**
 * Barra superior de vidrio que aparece al bajar en la ficha (como las páginas de la App Store):
 * título, mejor precio y botón de compra. Solo en el estilo Apple.
 */
export function StickyBuy({ title, best, visible }: { title: string; best: Offer | null; visible: boolean }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { v.setValue(visible ? 1 : 0); return; }
    Animated.spring(v, { toValue: visible ? 1 : 0, useNativeDriver: true, speed: 16, bounciness: 4 }).start();
  }, [visible, v, reduced]);
  if (!APPLE || !best || best.price == null) return null;
  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[s.wrap, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] }]}
    >
      <Glass solid style={s.bar} intensity={80}>
        <View style={s.info}>
          <Text numberOfLines={1} style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{title}</Text>
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>
            {formatMoney(best.price, best.currency)} · {STORE_NAMES[best.store]}
          </Text>
        </View>
        <PressableScale
          onPress={() => { tapLight(); Linking.openURL(best.url); }}
          accessibilityRole="link"
          accessibilityLabel={`Comprar en ${STORE_NAMES[best.store]}`}
          style={[s.btn, { backgroundColor: colors.accentFill }]}
        >
          <Text style={s.btnText}>Comprar</Text>
        </PressableScale>
      </Glass>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', top: 8, left: 12, right: 12, zIndex: 40 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 16, paddingRight: 8, borderRadius: 22 },
  info: { flex: 1, minWidth: 0 },
  btn: { paddingHorizontal: 18, minHeight: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
