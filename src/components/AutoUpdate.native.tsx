import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import * as Updates from 'expo-updates';
import { fonts, useTheme } from '../theme/tokens';

/** Al abrir la app comprueba si hay actualización; si la hay, avisa «Actualizando…», la descarga y reinicia. Un fallo no molesta. */
export function AutoUpdate() {
  const { colors } = useTheme();
  const [updating, setUpdating] = useState(false);
  useEffect(() => {
    if (!Updates.isEnabled) return; // desarrollo, Expo Go o build sin actualizaciones
    let alive = true;
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable || !alive) return;
        setUpdating(true);
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
      } catch {
        if (alive) setUpdating(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!updating) return null;
  return (
    <View style={[s.overlay, { backgroundColor: colors.bg }]} accessibilityLiveRegion="polite" accessibilityLabel="Actualizando la app">
      <ActivityIndicator size="large" color={colors.focus} />
      <Text style={[s.text, { color: colors.text, fontFamily: fonts.body }]}>Actualizando…</Text>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 1000, alignItems: 'center', justifyContent: 'center', gap: 14 },
  text: { fontSize: 17, fontWeight: '600' },
});
