import { View, Text, Image, StyleSheet } from 'react-native';
import { useTheme, fonts, APPLE } from '../theme/tokens';

/** Logotipo geométrico (dos barras comparadas en un cuadrado) + wordmark. Sin imágenes. */
export function Brand() {
  const { colors } = useTheme();
  return (
    <View style={s.row} accessibilityRole="header">
      {APPLE ? (
        <Image source={require('../../assets/brand-mark.png')} style={s.markImg} accessibilityIgnoresInvertColors accessibilityElementsHidden importantForAccessibility="no" />
      ) : (
      <View style={[s.mark, APPLE && s.markApple, { backgroundColor: colors.text }]} accessibilityElementsHidden importantForAccessibility="no">
        <View style={[s.bar, { width: 16, backgroundColor: colors.bg }]} />
        <View style={[s.bar, { width: 10, backgroundColor: colors.bg }]} />
      </View>
      )}
      <Text style={[s.word, APPLE && s.wordApple, { color: colors.text, fontFamily: fonts.display }]}>{APPLE ? 'Gangazo' : 'Comparador de Juegos'}</Text>
    </View>
  );
}

/** Lupa hecha con Views. */
export function SearchIcon({ color }: { color: string }) {
  return (
    <View style={s.icon} accessibilityElementsHidden importantForAccessibility="no">
      <View style={[s.lens, { borderColor: color }]} />
      <View style={[s.handle, { backgroundColor: color }]} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  mark: { width: 32, height: 32, borderRadius: 6, justifyContent: 'center', paddingLeft: 7, gap: 4 },
  bar: { height: 5, borderRadius: 1 },
  word: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  markApple: { borderRadius: 8 },
  markImg: { width: 40, height: 40 },
  wordApple: { fontSize: 32, lineHeight: 38, letterSpacing: 0.3, fontWeight: '800' },
  icon: { width: 20, height: 20 },
  lens: { position: 'absolute', left: 1, top: 1, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
  handle: { position: 'absolute', left: 12, top: 14, width: 7, height: 2, borderRadius: 1, transform: [{ rotate: '45deg' }] },
});
