import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme, fonts, fontSize, UNDERLINE } from '../src/theme/tokens';
import { pageMetadata } from '../src/features/seo';

/** Metadatos del HTML prerenderizado (web estática). */
export const generateMetadata = () => pageMetadata({ title: 'Página no encontrada | Comparador de Juegos', description: 'Esta página no existe.', noindex: true });

/** Ruta que no existe: mensaje claro y vuelta al inicio. */
export default function NotFound() {
  const { colors, radius } = useTheme();
  const router = useRouter();
  return (
    <View style={[s.wrap, { backgroundColor: colors.bg }]}>
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Esta página no existe</Text>
      <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md }}>Puede que el enlace esté mal escrito o que ya no exista.</Text>
      <Pressable onPress={() => router.replace('/')} accessibilityRole="link" accessibilityLabel="Ir al inicio" style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }]}>
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Ir al inicio</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'flex-start', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: fontSize.xl, fontWeight: '700' },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center' },
});
