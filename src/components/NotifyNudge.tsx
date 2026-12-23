import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ActionPill } from './ActionPill';
import { bgSupported, enableBackground, isBackgroundEnabled } from '../services/backgroundAlerts';
import { fonts, fontSize, useTheme } from '../theme/tokens';

/** Con un aviso puesto y las notificaciones apagadas, ofrece encenderlas ahí mismo: si no, el aviso solo se ve al abrir la app. */
export function NotifyNudge() {
  const { colors } = useTheme();
  const [state, setState] = useState<'hidden' | 'offer' | 'done' | 'denied'>('hidden');
  useEffect(() => {
    if (!bgSupported) return;
    let alive = true;
    void isBackgroundEnabled().then((on) => { if (alive && !on) setState('offer'); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (state === 'hidden') return null;
  if (state === 'offer') {
    const enable = () => { void enableBackground().then((r) => setState(r === 'granted' ? 'done' : 'denied')).catch(() => setState('denied')); };
    return <View style={s.box}><ActionPill onPress={enable} label="Avisarme con la app cerrada" icon="🔔" symbol="bell.badge.fill" /></View>;
  }
  return (
    <Text accessibilityLiveRegion="polite" style={[s.box, { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }]}>
      {state === 'done' ? 'Notificaciones activadas.' : 'Activa las notificaciones de Gangazo en los ajustes del móvil para recibir avisos.'}
    </Text>
  );
}

const s = StyleSheet.create({ box: { marginTop: 8 } });
