import { useEffect, useState } from 'react';
import { Text, Pressable, Platform, StyleSheet } from 'react-native';
import { disablePush, enablePush, getPushState, type PushState } from '../services/push';
import { useTheme, fonts, fontSize, UNDERLINE } from '../theme/tokens';

/** Activa o quita los avisos push de juegos gratis de Epic (solo web instalable/compatible; si no, no se muestra). */
export function PushToggle() {
  const { colors } = useTheme();
  const [state, setState] = useState<PushState>('unsupported');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    getPushState().then((st) => { if (alive) setState(st); });
    return () => { alive = false; };
  }, []);
  if (Platform.OS !== 'web') {
    // Push nativo exige APNs (cuenta de pago de Apple): se explica en vez de ocultar el botón sin más.
    return <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Los avisos de juegos gratis de Epic funcionan en la web instalada (Safari › Añadir a pantalla de inicio). En esta app no están disponibles.</Text>;
  }
  if (state === 'unsupported') return null;
  const on = state === 'on';
  const run = async () => {
    setBusy(true);
    const next = await (on ? disablePush() : enablePush());
    setState(next);
    setBusy(false);
  };
  const t = { color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' as const };
  if (state === 'denied') {
    return <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Las notificaciones están bloqueadas en este navegador; actívalas en sus ajustes para recibir avisos de juegos gratis.</Text>;
  }
  return (
    <Pressable onPress={run} disabled={busy} accessibilityRole="button" accessibilityState={{ checked: on }} style={s.link}>
      <Text style={t}>{on ? 'Quitar avisos de juegos gratis' : 'Avisarme de los juegos gratis de Epic'}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  hint: { fontSize: fontSize.xs, lineHeight: 18, marginTop: 8 },
});
