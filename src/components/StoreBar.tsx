import { ScrollView, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { PressableScale } from './PressableScale';
import { StoreLogo } from './StoreLogo';
import { STORE_PAGES, STORE_PAGE_IDS } from '../features/storePages';
import { tapLight } from '../lib/haptics';
import { fonts, useTheme } from '../theme/tokens';

/** Barra de tiendas del inicio: un toque abre las ofertas de esa tienda. */
export function StoreBar() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.row}>
      {STORE_PAGE_IDS.map((id) => (
        <PressableScale key={id} onPress={() => { tapLight(); router.push({ pathname: '/tienda/[store]', params: { store: id } }); }}
          accessibilityRole="link" accessibilityLabel={`Ofertas en ${STORE_PAGES[id]?.name}`} style={[s.chip, { backgroundColor: colors.surface }]}>
          <StoreLogo store={id} size={24} />
          <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: 13, fontWeight: '700' }}>{STORE_PAGES[id]?.name}</Text>
        </PressableScale>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  row: { paddingHorizontal: 16, gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 14, minHeight: 40, borderRadius: 999 },
});
