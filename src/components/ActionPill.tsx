import { StyleSheet, Text, View } from 'react-native';
import type { SFSymbol } from 'expo-symbols';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { APPLE, fonts, fontSize, useDepth, useTheme, UNDERLINE } from '../theme/tokens';

/**
 * Acción secundaria. En iPhone: cápsula con relieve y un icono en círculo azul; en la web: el enlace subrayado de siempre.
 * `icon` es un glifo corto (↻, ⇩…).
 */
export function ActionPill({ label, icon, symbol, onPress, disabled, accessibilityState, role = 'button' }: {
  role?: 'button' | 'link'; label: string; icon: string; symbol?: SFSymbol; onPress: () => void; disabled?: boolean; accessibilityState?: { checked?: boolean };
}) {
  const { colors } = useTheme();
  const depth = useDepth();
  if (!APPLE) {
    return (
      <PressableScale onPress={onPress} disabled={disabled} accessibilityRole={role} accessibilityLabel={label} accessibilityState={accessibilityState} style={s.link}>
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{label}</Text>
      </PressableScale>
    );
  }
  return (
    <View style={[s.wrap, depth.soft]}>
      <PressableScale
        onPress={onPress}
        disabled={disabled}
        accessibilityRole={role}
        accessibilityLabel={label}
        accessibilityState={accessibilityState}
        scaleTo={0.95}
        style={[s.pill, depth.hairline, { backgroundColor: colors.surface, opacity: disabled ? 0.6 : 1 }]}
      >
        <View style={[s.dot, { backgroundColor: colors.accentFill }]}>
          {symbol ? <Icon symbol={symbol} glyph={icon} size={17} color="#FFFFFF" /> : <Text style={s.glyph}>{icon}</Text>}
        </View>
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600', letterSpacing: -0.2, flexShrink: 1 }}>{label}</Text>
      </PressableScale>
    </View>
  );
}

const s = StyleSheet.create({
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  wrap: { alignSelf: 'flex-start', marginVertical: 5, borderRadius: 23 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingLeft: 6, paddingRight: 18, borderRadius: 23 },
  dot: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  glyph: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', marginTop: -1 },
});
