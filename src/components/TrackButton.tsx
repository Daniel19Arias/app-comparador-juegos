import { useEffect, useRef, useState } from 'react';
import { tapLight } from '../lib/haptics';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { requestTracking } from '../services/tracking';
import { addRequested, loadRequested } from '../features/tracking';
import { getAppStorage } from '../features/storage';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE } from '../theme/tokens';

type State = 'idle' | 'sending' | 'done' | 'full' | 'rate' | 'error';

/** "Seguir precio": pide que la ingesta empiece a guardar el historial de este juego. */
export function TrackButton({ gameKey, title }: { gameKey: string; title: string }) {
  const { colors, radius } = useTheme();
  const [state, setState] = useState<State>('idle');
  const [focused, setFocused] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    loadRequested(getAppStorage()).then((list) => {
      if (alive.current && list.includes(gameKey)) setState('done');
    });
    return () => { alive.current = false; };
  }, [gameKey]);

  const send = async () => {
    setState('sending');
    const r = await requestTracking(title);
    if (!alive.current) return;
    if (r === 'ok') { setState('done'); void addRequested(getAppStorage(), gameKey); }
    else setState(r === 'full' ? 'full' : r === 'rate' ? 'rate' : 'error');
  };

  const msg =
    state === 'done' ? 'Pedido. Empezaremos a guardar su historial en la próxima actualización (cada 12 horas).'
    : state === 'full' ? 'Ahora mismo no aceptamos más juegos nuevos. Inténtalo más adelante.'
    : state === 'rate' ? 'Has pedido demasiados juegos hoy. Inténtalo mañana.'
    : state === 'error' ? 'No se pudo enviar. Inténtalo de nuevo.'
    : null;

  return (
    <View style={s.wrap}>
      {state !== 'done' && state !== 'full' && (
        <Pressable
          onPress={() => { tapLight(); send(); }}
          disabled={state === 'sending'}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="button"
          accessibilityLabel={`Seguir el precio de ${title}`}
          style={[s.btn, { borderColor: colors.border, borderRadius: radius.row, opacity: state === 'sending' ? 0.6 : 1 }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: colors.accentFill, paddingHorizontal: 20 }, focusRing(colors.focus, focused)]}
        >
          <Text style={{ color: APPLE ? '#FFFFFF' : colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>
            {state === 'sending' ? 'Enviando…' : 'Seguir el precio'}
          </Text>
        </Pressable>
      )}
      {msg && (
        <Text accessibilityLiveRegion="polite" style={[s.msg, { color: state === 'error' ? colors.danger : colors.textMuted, fontFamily: fonts.body }]}>{msg}</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 8 },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start' },
  msg: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});
