import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { fonts, useTheme } from '../theme/tokens';

/** Si la comprobación tarda más, se sigue con la app (la intro no espera a una red lenta). */
const CHECK_TIMEOUT_MS = 3500;

type Phase = 'checking' | 'updating' | 'done';

/**
 * Al abrir la app comprueba EAS Update ANTES de la intro. Sin novedades (o con error o red lenta) deja pasar a `children`
 * (la animación del logotipo); con una, muestra «Actualizando…», descarga y reinicia (la intro sale tras el reinicio).
 */
export function AutoUpdate({ children }: { children?: ReactNode }) {
  const { colors } = useTheme();
  const [phase, setPhase] = useState<Phase>(Updates.isEnabled ? 'checking' : 'done');
  useEffect(() => {
    if (!Updates.isEnabled) return; // desarrollo, Expo Go o build sin actualizaciones
    let alive = true;
    const timer = setTimeout(() => { if (alive) setPhase((p) => (p === 'checking' ? 'done' : p)); }, CHECK_TIMEOUT_MS);
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!alive) return;
        if (!check.isAvailable) { setPhase('done'); return; }
        setPhase('updating');
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
      } catch {
        if (alive) setPhase('done');
      }
    })();
    return () => { alive = false; clearTimeout(timer); };
  }, []);
  if (phase === 'done') return <>{children}</>;
  return (
    <View style={[s.overlay, { backgroundColor: colors.bg }]} accessibilityLiveRegion="polite" accessibilityLabel={phase === 'updating' ? 'Actualizando la app' : 'Abriendo la app'}>
      {phase === 'updating' && (
        <>
          <ActivityIndicator size="large" color={colors.focus} />
          <Text style={[s.text, { color: colors.text, fontFamily: fonts.body }]}>Actualizando…</Text>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 1000, alignItems: 'center', justifyContent: 'center', gap: 14 },
  text: { fontSize: 17, fontWeight: '600' },
});
