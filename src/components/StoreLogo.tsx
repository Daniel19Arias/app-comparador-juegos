import { Image, Text, View } from 'react-native';
import type { StoreId } from '../stores/types';
import { STORE_COLORS, STORE_NAMES } from '../theme/stores';
import { fonts } from '../theme/tokens';

// Logos en blanco (glifos de Simple Icons, CC0) para pintar sobre el color de cada tienda. Marcas de sus propietarios.
const LOGOS: Partial<Record<StoreId, number>> = {
  steam: require('../../assets/stores/steam.png'),
  epic: require('../../assets/stores/epic.png'),
  gog: require('../../assets/stores/gog.png'),
  xbox: require('../../assets/stores/xbox.png'),
  playstation: require('../../assets/stores/playstation.png'),
  nintendo: require('../../assets/stores/nintendo.png'),
};

/** Círculo con el color de la tienda y su logo en blanco; sin logo disponible, la inicial. */
export function StoreLogo({ store, size = 34, radius }: { store: StoreId; size?: number; radius?: number }) {
  const logo = LOGOS[store];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: radius ?? size / 2, backgroundColor: STORE_COLORS[store], alignItems: 'center', justifyContent: 'center' }}
    >
      {logo != null ? (
        <Image source={logo} style={{ width: size * 0.56, height: size * 0.56 }} resizeMode="contain" accessibilityIgnoresInvertColors />
      ) : (
        <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: size * 0.44, fontWeight: '800' }}>{STORE_NAMES[store].charAt(0)}</Text>
      )}
    </View>
  );
}
