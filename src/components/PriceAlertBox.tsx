import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import type { GameResult } from '../services/grouping';
import { parseTarget, type PriceAlert } from '../features/alerts';
import { formatMoney } from '../features/money';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';

/** Fija o quita el precio objetivo de un juego. Solo se guarda en este dispositivo. */
export function PriceAlertBox({ game, current, onSet, onClear }: { game: GameResult; current?: PriceAlert; onSet: (a: PriceAlert) => void; onClear: () => void }) {
  const { colors, radius } = useTheme();
  const best = game.best;
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [f1, setF1] = useState(false);
  const [f2, setF2] = useState(false);
  if (!best || best.price == null) return null;

  const save = () => {
    const target = parseTarget(text);
    if (target == null) { setInvalid(true); return; }
    setInvalid(false);
    setText('');
    onSet({ key: game.key, title: game.title, target, currency: best.currency });
  };
  const text1 = { color: colors.text, fontFamily: fonts.body };

  if (current) {
    return (
      <View style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }]}>
        <Text style={[s.line, text1]}>Aviso activo: {formatMoney(current.target, current.currency)} o menos</Text>
        <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Lo comprobamos cada vez que abres la app. Solo en este dispositivo.</Text>
        <Pressable
          onPress={onClear}
          onFocus={(e) => setF2(focusVisible(e))}
          onBlur={() => setF2(false)}
          accessibilityRole="button"
          accessibilityLabel="Quitar el aviso de precio"
          style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, f2)]}
        >
          <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Quitar aviso</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }]}>
      <Text style={[s.line, text1]}>Avísame cuando baje de ({best.currency})</Text>
      <View style={s.form}>
        <TextInput
          value={text}
          onChangeText={(t) => { setText(t); setInvalid(false); }}
          onSubmitEditing={save}
          placeholder={String(Math.max(1, Math.floor(best.price * 0.8)))}
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          accessibilityLabel={`Precio objetivo en ${best.currency}`}
          style={[s.input, { color: colors.text, borderColor: invalid ? colors.danger : colors.border, borderRadius: radius.row, fontFamily: fonts.body }]}
        />
        <Pressable
          onPress={save}
          onFocus={(e) => setF1(focusVisible(e))}
          onBlur={() => setF1(false)}
          accessibilityRole="button"
          accessibilityLabel="Crear aviso de precio"
          style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }, focusRing(colors.focus, f1)]}
        >
          <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Avisarme</Text>
        </Pressable>
      </View>
      {invalid && <Text style={[s.hint, { color: colors.danger, fontFamily: fonts.body }]}>Escribe un importe válido, por ejemplo 19,99.</Text>}
      <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Precio actual: {formatMoney(best.price, best.currency)}. El aviso se muestra al abrir la app y solo vive en este dispositivo.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderWidth: 1, padding: 12, marginTop: 16 },
  line: { fontSize: fontSize.md, fontWeight: '600' },
  form: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, paddingHorizontal: 10, fontSize: fontSize.md },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, flexShrink: 0, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 0 },
  hint: { fontSize: fontSize.xs, lineHeight: 18, marginTop: 8 },
});
