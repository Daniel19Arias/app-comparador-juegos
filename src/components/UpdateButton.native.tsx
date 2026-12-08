import { useState } from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import * as Updates from 'expo-updates';
import { useTheme, fonts, fontSize, UNDERLINE } from '../theme/tokens';

type Phase = 'idle' | 'checking' | 'downloading' | 'uptodate' | 'error';

const LABEL: Record<Phase, string> = {
  idle: 'Buscar actualización',
  checking: 'Buscando…',
  downloading: 'Descargando…',
  uptodate: 'Ya tienes la última versión',
  error: 'No se pudo comprobar. Reintentar',
};

/** Busca y aplica a mano una actualización por aire (EAS Update): descarga y reinicia la app. */
export function UpdateButton() {
  const { colors } = useTheme();
  const [phase, setPhase] = useState<Phase>('idle');
  if (!Updates.isEnabled) return null; // desarrollo, Expo Go o build sin actualizaciones
  const busy = phase === 'checking' || phase === 'downloading';
  const run = async () => {
    try {
      setPhase('checking');
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        setPhase('uptodate');
        return;
      }
      setPhase('downloading');
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch {
      setPhase('error');
    }
  };
  const id = Updates.updateId ? Updates.updateId.slice(0, 8) : 'de fábrica';
  return (
    <>
      <Pressable onPress={run} disabled={busy} accessibilityRole="button" accessibilityLabel={LABEL[phase]} style={s.link}>
        <Text style={[s.t, { color: colors.focus, fontFamily: fonts.body }]}>{LABEL[phase]}</Text>
      </Pressable>
      <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Versión {Updates.runtimeVersion ?? '?'} · actualización {id}</Text>
    </>
  );
}

const s = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  t: { textDecorationLine: UNDERLINE, fontSize: fontSize.sm, fontWeight: '600' },
  hint: { fontSize: fontSize.xs, lineHeight: 18 },
});
