import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { DEMOS, DEMO_NOTE } from '../features/redeemDemo';
import { useRedeemDemo } from '../features/useRedeemDemo';
import { announce } from '../lib/announce';
import { fonts, fontSize, useReducedMotion, useTheme } from '../theme/tokens';

/** «Ver cómo se canjea» en la app: la misma demostración ilustrada que en la web. */
export function RedeemDemo() {
  const { colors } = useTheme();
  const d = useRedeemDemo();
  const { step, index, last, playing } = d;
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  // El botón que hay que pulsar late y cada pantalla entra fundiéndose (quietos con «reducir movimiento»).
  useEffect(() => {
    if (reduced) { pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);
  useEffect(() => {
    if (!reduced) {
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
    }
    if (index > 0) announce(`Paso ${index + 1} de ${last + 1}. ${step.caption}`);
  }, [d.demo.id, index]); // eslint-disable-line react-hooks/exhaustive-deps

  const text = { color: colors.text, fontFamily: fonts.body };
  const control = (label: string, onPress: () => void, primary: boolean, disabled = false, name?: string) => (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={name ?? label} accessibilityState={{ disabled }} style={[s.ctl, { backgroundColor: primary ? colors.focus : colors.surfaceAlt, opacity: disabled ? 0.4 : 1 }]}>
      <Text style={[s.ctlText, { color: primary ? '#FFFFFF' : colors.text, fontFamily: fonts.body }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[s.box, { backgroundColor: colors.surface }]}>
      <Text accessibilityRole="header" aria-level={2} style={[text, s.h]}>Cómo se canjea, paso a paso</Text>
      <View style={s.row}>
        {DEMOS.map((x) => {
          const on = d.demo.id === x.id;
          return (
            <Pressable key={x.id} onPress={() => d.select(x.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.tab, { backgroundColor: on ? colors.text : colors.surfaceAlt }]}>
              <Text style={[s.ctlText, { color: on ? colors.bg : colors.text, fontFamily: fonts.body }]}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[s.phone, { borderColor: colors.border, backgroundColor: colors.bg }]}>
        <Text style={[s.bar, { color: colors.textMuted, borderBottomColor: colors.border, fontFamily: fonts.body }]}>{step.where}</Text>
        <Animated.View style={[s.screen, { opacity: fade }]}>
          {!step.cta && <Text style={s.ok}>✓</Text>}
          <Text style={[text, s.title]}>{step.title}</Text>
          {step.lines.map((l) => <Text key={l} style={[s.field, { color: colors.textMuted, backgroundColor: colors.surfaceAlt, fontFamily: fonts.body }]}>{l}</Text>)}
          {step.cta && (
            <Animated.View style={{ alignSelf: 'stretch', transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
              {control(step.cta, () => d.go(index + 1), true)}
            </Animated.View>
          )}
        </Animated.View>
      </View>
      <Text style={[text, s.cap]}>Paso {index + 1} de {last + 1}. {step.caption}</Text>
      <View style={s.row}>
        {control('‹', () => d.go(index - 1), false, index === 0, 'Anterior')}
        {control(playing ? 'Pausar' : index === last ? 'Ver otra vez' : '▶ Reproducir', d.toggle, true)}
        {control('›', () => d.go(index + 1), false, index === last, 'Siguiente')}
      </View>
      <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>{DEMO_NOTE}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: 14, padding: 16, gap: 12, alignItems: 'center' },
  h: { fontSize: fontSize.lg, fontWeight: '700', alignSelf: 'flex-start' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  tab: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center' },
  phone: { width: '100%', maxWidth: 300, borderWidth: 2, borderRadius: 24, overflow: 'hidden' },
  bar: { textAlign: 'center', paddingVertical: 8, fontSize: fontSize.sm, fontWeight: '700', borderBottomWidth: 1 },
  screen: { minHeight: 240, padding: 16, gap: 10, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.lg, fontWeight: '800', textAlign: 'center' },
  field: { alignSelf: 'stretch', textAlign: 'center', paddingVertical: 10, borderRadius: 8, overflow: 'hidden', fontSize: fontSize.sm },
  ok: { fontSize: 44, color: '#34C759', fontWeight: '800' },
  cap: { fontSize: fontSize.md, lineHeight: 22, textAlign: 'center', minHeight: 44 },
  ctl: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  ctlText: { fontSize: fontSize.sm, fontWeight: '700' },
  note: { fontSize: fontSize.xs, textAlign: 'center' },
});
