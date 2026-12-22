import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { tapLight } from '../lib/haptics';
import { fetchCountryPrices } from '../services/otherCountries';
import type { CountryPrice } from '../features/otherCountries';
import type { GameResult } from '../services/grouping';
import { formatMoney } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE } from '../theme/tokens';

/** «En otros países»: bajo demanda, solo referencia (sin convertir monedas). */
export function OtherCountries({ game }: { game: Pick<GameResult, 'key' | 'title'> }) {
  const { colors } = useTheme();
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [rows, setRows] = useState<CountryPrice[]>([]);
  const [focused, setFocused] = useState(false);
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => () => ctrl.current?.abort(), []);
  useEffect(() => { ctrl.current?.abort(); setState('idle'); setRows([]); }, [game.key]);

  const load = () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState('loading');
    fetchCountryPrices(game, c.signal)
      .then((r) => { if (!c.signal.aborted) { setRows(r); setState('done'); } })
      .catch(() => { if (!c.signal.aborted) setState('error'); });
  };

  const muted = { color: colors.textMuted, fontFamily: fonts.body };
  const text = { color: colors.text, fontFamily: fonts.body };
  return (
    <View>
      {state !== 'done' && (
        <Pressable
          onPress={() => { tapLight(); load(); }}
          disabled={state === 'loading'}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="button"
          accessibilityLabel="Ver precios en otros países"
          style={[s.btn, { borderColor: colors.border, opacity: state === 'loading' ? 0.6 : 1 }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: colors.accentFill, paddingHorizontal: 20 }, focusRing(colors.focus, focused)]}
        >
          <Text style={{ color: APPLE ? '#FFFFFF' : colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>
            {state === 'loading' ? 'Consultando…' : 'Ver precios en otros países'}
          </Text>
        </Pressable>
      )}
      {state === 'error' && <Text accessibilityLiveRegion="polite" style={[s.note, { color: colors.danger, fontFamily: fonts.body }]}>No se pudo consultar. Inténtalo de nuevo.</Text>}
      {state === 'done' && rows.map((r) => (
        <View key={r.code} style={[s.row, { borderBottomColor: colors.border }]}>
          <Text style={[text, { fontSize: fontSize.md, flexShrink: 1 }]}>{r.name}</Text>
          {r.status === 'ok' && r.offer && r.offer.price != null ? (
            <Pressable accessibilityRole="link" accessibilityLabel={`${r.name}: ${formatMoney(r.offer.price, r.offer.currency)} en ${STORE_NAMES[r.offer.store]}`} onPress={() => { void Linking.openURL(r.offer!.url); }}>
              <Text style={[text, { fontSize: fontSize.md, fontWeight: '700', textAlign: 'right' }]}>{formatMoney(r.offer.price, r.offer.currency)}</Text>
              <Text style={[muted, { fontSize: fontSize.sm, textAlign: 'right' }]}>{STORE_NAMES[r.offer.store]} · en su moneda</Text>
            </Pressable>
          ) : (
            <Text style={[muted, { fontSize: fontSize.sm }]}>{r.status === 'error' ? 'No disponible ahora' : 'Sin precio'}</Text>
          )}
        </View>
      ))}
      <Text style={[s.note, muted]}>Referencia: muchas tiendas bloquean comprar con otra región. Los importes están en la moneda de cada país, sin convertir.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start', borderRadius: 2 },
  row: { minHeight: 48, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 4 },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});
