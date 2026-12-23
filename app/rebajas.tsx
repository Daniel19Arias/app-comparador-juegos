import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DealList } from '../src/components/DealList';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { SalesSection } from '../src/components/SalesSection';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';
import { SalesPage } from '../src/web';

/** «Rebajas de Steam»: SOLO Steam: sus eventos oficiales y todas sus ofertas con -50 % o más. */
function AppRebajas() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <DealList
      store="steam"
      minimum={50}
      empty="Ahora mismo no hay ofertas de Steam de ese tamaño."
      header={
        <>
          <ScreenHeader title="Rebajas de Steam" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} backLabel="Volver" />
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 }}>
            Esta página es solo de Steam. Las ofertas de las demás tiendas están en «Ofertas».
          </Text>
          <View style={{ marginTop: 8 }}><SalesSection /></View>
          <Text accessibilityRole="header" aria-level={2} style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700', marginTop: 28 }}>Ofertas de Steam con -50 % o más</Text>
        </>
      }
      footer={
        <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18, marginTop: 20 }}>
          Fechas de los eventos publicadas por Steam.
        </Text>
      }
    />
  );
}

export default function Rebajas() {
  return WEB_APP ? <SalesPage /> : <AppRebajas />;
}
