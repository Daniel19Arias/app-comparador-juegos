import { announce } from '../lib/announce';
import { useState } from 'react';
import { tapSuccess } from '../lib/haptics';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import type { GameResult } from '../services/grouping';
import { parseTarget, parsePct, ruleText, suggestTargets, type AlertKind, type PriceAlert } from '../features/alerts';
import { NotifyNudge } from './NotifyNudge';
import { bgSupported } from '../services/backgroundAlerts';
import { formatMoney } from '../features/money';
import { APPLE, useTheme, useDepth, fonts, fontSize, focusRing, focusVisible, UNDERLINE } from '../theme/tokens';

/** Cuándo se entera el usuario: la app del móvil también puede avisar cerrada, si activa las notificaciones. */
const ALERT_WHEN = bgSupported
  ? 'Lo comprobamos al abrir la app y, con las notificaciones activadas, también con ella cerrada.'
  : 'Lo comprobamos cada vez que abres Gangazo.';

/** Fija o quita el precio objetivo de un juego. */
export function PriceAlertBox({ game, current, onSet, onClear }: { game: GameResult; current?: PriceAlert; onSet: (a: PriceAlert) => void; onClear: () => void }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const best = game.best;
  const [kind, setKind] = useState<AlertKind>('price');
  const [text, setText] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [f1, setF1] = useState(false);
  const [f2, setF2] = useState(false);
  if (!best || best.price == null) return null;

  const save = () => {
    const base = { key: game.key, title: game.title, currency: best.currency };
    setInvalid(false);
    if (kind === 'low') { onSet({ ...base, target: best.price as number, kind }); return; }
    if (kind === 'discount') {
      const pct = parsePct(text);
      if (pct == null) { setInvalid(true); return; }
      setText('');
      onSet({ ...base, target: best.price as number, kind, pct });
      return;
    }
    const target = parseTarget(text);
    if (target == null) { setInvalid(true); return; }
    setText('');
    onSet({ ...base, target });
  };
  const text1 = { color: colors.text, fontFamily: fonts.body };

  if (current) {
    return (
      <View style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }, APPLE && s.boxApple, APPLE && { backgroundColor: colors.surface, borderRadius: radius.cover }, APPLE && depth.card]}>
        <Text style={[s.line, text1]}>Aviso activo: {ruleText(current, formatMoney)}</Text>
        <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>{ALERT_WHEN}</Text>
        <NotifyNudge />
        <Pressable
          onPress={onClear}
          onFocus={(e) => setF2(focusVisible(e))}
          onBlur={() => setF2(false)}
          accessibilityRole="button"
          accessibilityLabel="Quitar el aviso de precio"
          style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: colors.surfaceAlt, paddingHorizontal: 18 }, focusRing(colors.focus, f2)]}
        >
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Quitar aviso</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }, APPLE && s.boxApple, APPLE && { backgroundColor: colors.surface, borderRadius: radius.cover }, APPLE && depth.card]}>
      <Text style={[s.line, text1]}>Avísame si</Text>
      <View style={s.kinds} accessibilityRole="radiogroup">
        {([['price', 'baja de un precio'], ['low', 'llega a su mínimo'], ['discount', 'tiene un descuento']] as const).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => { setKind(k); setInvalid(false); setText(''); }}
            accessibilityRole="radio"
            accessibilityLabel={`Avísame si ${label}`}
            aria-checked={kind === k} accessibilityState={{ checked: kind === k }}
            style={[s.kind, { borderColor: kind === k ? colors.text : colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: kind === k ? colors.accentFill : colors.surfaceAlt, paddingHorizontal: 14 }]}
          >
            <Text style={{ color: APPLE && kind === k ? '#FFFFFF' : kind === k ? colors.text : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: kind === k ? '700' : '400' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={s.form}>
        {kind !== 'low' && (
          <TextInput
            value={text}
            onChangeText={(t) => { setText(t); setInvalid(false); }}
            onSubmitEditing={save}
            placeholder={kind === 'price' ? String(Math.max(1, Math.floor(best.price * 0.8))) : '30'}
            placeholderTextColor={colors.textMuted}
            keyboardType="decimal-pad"
            accessibilityLabel={kind === 'price' ? `Precio objetivo en ${best.currency}` : 'Descuento mínimo en porcentaje'}
            style={[s.input, { color: colors.text, borderColor: invalid ? colors.danger : colors.border, borderRadius: radius.row, fontFamily: fonts.body }, APPLE && { borderWidth: invalid ? 1 : 0, backgroundColor: colors.surfaceAlt }]}
          />
        )}
        <Pressable
          onPress={() => { tapSuccess(); announce('Aviso de precio guardado'); save(); }}
          onFocus={(e) => setF1(focusVisible(e))}
          onBlur={() => setF1(false)}
          accessibilityRole="button"
          accessibilityLabel="Crear aviso de precio"
          style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: colors.accentFill, paddingHorizontal: 18 }, focusRing(colors.focus, f1)]}
        >
          <Text style={{ color: APPLE ? '#FFFFFF' : colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Avisarme</Text>
        </Pressable>
      </View>
      {kind === 'price' && (
        <View style={s.kinds}>
          {suggestTargets(best.price).map((t) => (
            <Pressable
              key={t}
              onPress={() => { tapSuccess(); announce('Aviso de precio guardado'); onSet({ key: game.key, title: game.title, currency: best.currency, target: t }); }}
              accessibilityRole="button"
              accessibilityLabel={`Avisarme si baja de ${formatMoney(t, best.currency)}`}
              style={[s.kind, { borderColor: colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: colors.surfaceAlt, paddingHorizontal: 14 }]}
            >
              <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Si baja de {formatMoney(t, best.currency)}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {invalid && <Text style={[s.hint, { color: colors.danger, fontFamily: fonts.body }]}>{kind === 'price' ? 'Escribe un importe válido, por ejemplo 19,99.' : 'Escribe un descuento entre 5 y 95, por ejemplo 30.'}</Text>}
      <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Precio actual: {formatMoney(best.price, best.currency)}. {ALERT_WHEN}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  boxApple: { borderWidth: 0, padding: 16 },
  box: { borderWidth: 1, padding: 12, marginTop: 16 },
  line: { fontSize: fontSize.md, fontWeight: '600' },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  kind: { borderWidth: 1, minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' },
  form: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, paddingHorizontal: 10, fontSize: fontSize.md },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, flexShrink: 0, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 0 },
  hint: { fontSize: fontSize.xs, lineHeight: 18, marginTop: 8 },
});
