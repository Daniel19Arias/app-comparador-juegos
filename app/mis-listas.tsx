import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Page } from '../src/web';
import { Icon } from '../src/components/Icon';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { SectionHeader } from '../src/components/SectionHeader';
import { StoreRow } from '../src/components/StoreRow';
import { GRID_PADDING } from '../src/components/useGrid';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { ruleText } from '../src/features/alerts';
import { formatMoney } from '../src/features/money';
import { titleFromKey } from '../src/features/owned';
import { titleForKey } from '../src/features/staticGames';
import { useAlertList, useFavorites, useOwned } from '../src/features/useStoredState';
import { tapLight } from '../src/lib/haptics';
import { fonts, fontSize, useTheme, WEB_APP } from '../src/theme/tokens';

function Remove({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={() => { tapLight(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} style={s.remove}>
      <Icon symbol="trash" glyph="✕" size={17} color={colors.textMuted} />
    </Pressable>
  );
}

/** Todos los avisos de precio (también los de juegos que no son favoritos) y los juegos marcados «Ya lo tengo», para revisarlos y quitarlos. */
function MyLists() {
  const { colors } = useTheme();
  const router = useRouter();
  const { alerts, clear } = useAlertList();
  const { owned, toggle } = useOwned();
  const { favorites } = useFavorites();
  const open = (key: string) => router.push({ pathname: '/juego/[key]', params: { key } });
  const imageOf = (key: string) => favorites.find((f) => f.key === key)?.imageUrl;
  const note = (text: string) => <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 }}>{text}</Text>;
  const header = (
    <>
      {WEB_APP
        ? <Text accessibilityRole="header" aria-level={1} style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Mis avisos y juegos</Text>
        : <ScreenHeader title="Mis avisos y juegos" onBack={() => (router.canGoBack() ? router.back() : router.replace('/ajustes'))} />}
      <View style={s.block}>
        <SectionHeader title={alerts.length ? `Avisos de precio (${alerts.length})` : 'Avisos de precio'} />
        {alerts.length === 0 && note('No tienes ninguno. Abre un juego y elige a qué precio quieres que te avisemos.')}
        {alerts.map((a, i) => (
          <StoreRow
            key={a.key}
            uri={imageOf(a.key)}
            title={a.title}
            subtitle={`Avisar: ${ruleText(a, formatMoney)}`}
            onPress={() => open(a.key)}
            label={`${a.title}. Aviso: ${ruleText(a, formatMoney)}. Abrir ficha`}
            last={i === alerts.length - 1}
            trailing={<Remove label={`Quitar el aviso de ${a.title}`} onPress={() => clear(a.key)} />}
          />
        ))}
      </View>
      <View style={s.block}>
        <SectionHeader title={owned.length ? `Ya los tienes (${owned.length})` : 'Ya los tienes'} />
        {owned.length === 0 && note('Marca «Ya lo tengo» en la ficha de un juego, o importa tu biblioteca desde Favoritos, y dejaremos de avisarte de él.')}
      </View>
    </>
  );
  // Una biblioteca importada puede tener 500 juegos: lista virtualizada y sin miniaturas (buscar 500 portadas saturaría Steam).
  return (
    <FlatList
      data={owned}
      keyExtractor={(key) => key}
      ListHeaderComponent={header}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]}
      renderItem={({ item: key, index }) => {
        const title = titleForKey(key) ?? titleFromKey(key);
        return (
          <StoreRow
            thumb={<View />}
            title={title}
            onPress={() => open(key)}
            label={`${title}. Ya lo tienes. Abrir ficha`}
            last={index === owned.length - 1}
            trailing={<Remove label={`Quitar ${title} de los que ya tienes`} onPress={() => toggle(key)} />}
          />
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: GRID_PADDING },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.9 },
  block: { marginTop: 24 },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});

export default function MisListas() {
  return WEB_APP ? <Page label="Mis avisos y juegos" width="form"><MyLists /></Page> : <MyLists />;
}
