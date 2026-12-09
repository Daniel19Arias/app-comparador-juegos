import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CoverArt } from './CoverArt';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { alertKind, ruleText, type PriceAlert } from '../features/alerts';
import type { Favorite } from '../features/favorites';
import { formatMoney } from '../features/money';
import { tapLight, tapSelection } from '../lib/haptics';
import { fonts, fontSize, useDepth, useTheme } from '../theme/tokens';

type Tab = 'all' | 'alert';

/**
 * Lista de favoritos en iPhone: título grande con contador, selector «Todos / Con aviso» y filas en una tarjeta agrupada
 * (portada, título, aviso de precio si lo hay y flecha). Tocar abre la ficha; el marcador quita el favorito.
 */
export function FavoritesList({ items, getAlert, isOwned, onRemove }: {
  items: Favorite[];
  getAlert: (key: string) => PriceAlert | undefined;
  isOwned: (key: string) => boolean;
  onRemove: (key: string) => void;
}) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('all');
  const withAlert = useMemo(() => items.filter((f) => getAlert(f.key)), [items, getAlert]);
  const shown = tab === 'alert' ? withAlert : items;
  const seg = (id: Tab, label: string, n: number) => {
    const on = tab === id;
    return (
      <Pressable
        key={id}
        onPress={() => { tapSelection(); setTab(id); }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${label}, ${n}`}
        style={[s.seg, on && { backgroundColor: colors.focus }]}
      >
        <Text style={{ color: on ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{label} · {n}</Text>
      </Pressable>
    );
  };
  return (
    <View>
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Favoritos</Text>
      <View style={[s.segWrap, { backgroundColor: colors.surface }]}>
        {seg('all', 'Todos', items.length)}
        {seg('alert', 'Con aviso', withAlert.length)}
      </View>
      {shown.length === 0 ? (
        <View style={s.empty}>
          <Icon symbol="bell.slash" glyph="🔕" size={34} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md, textAlign: 'center', marginTop: 10 }}>
            Ningún favorito tiene aviso de precio. Ábrelo y toca «Avísame cuando».
          </Text>
        </View>
      ) : (
        <View style={[s.card, { backgroundColor: colors.surface, borderRadius: radius.plate }, depth.card]}>
          {shown.map((f, i) => {
            const a = getAlert(f.key);
            const sub = isOwned(f.key) ? 'Ya lo tienes' : a ? `Aviso: ${ruleText(a, formatMoney)}` : 'Sin aviso de precio';
            return (
              <View key={f.key} style={[s.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }]}>
                <View style={s.mainWrap}>
                <PressableScale
                  onPress={() => { tapLight(); router.push({ pathname: '/juego/[key]', params: { key: f.key } }); }}
                  accessibilityRole="link"
                  accessibilityLabel={`${f.title}. ${sub}. Abrir ficha`}
                  scaleTo={0.98}
                  style={s.main}
                >
                  <View style={[s.thumb, { backgroundColor: colors.surfaceAlt }]}>
                    <CoverArt uri={f.imageUrl} title={f.title} size="sm" label={false} />
                  </View>
                  <View style={s.text}>
                    <Text numberOfLines={2} style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700', letterSpacing: -0.2 }}>{f.title}</Text>
                    <Text numberOfLines={1} style={{ color: a && alertKind(a) ? colors.focus : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, marginTop: 2 }}>{sub}</Text>
                  </View>
                  <Icon symbol="chevron.right" glyph="›" size={14} color={colors.textMuted} weight="bold" />
                </PressableScale>
                </View>
                <Pressable
                  onPress={() => { tapLight(); onRemove(f.key); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${f.title} de favoritos`}
                  hitSlop={6}
                  style={s.remove}
                >
                  <Icon symbol="bookmark.fill" glyph="★" size={18} color={colors.focus} />
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.9, marginTop: 4 },
  segWrap: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 999, padding: 4, marginTop: 14, marginBottom: 16 },
  seg: { minHeight: 36, paddingHorizontal: 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  card: { overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  mainWrap: { flex: 1 },
  main: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumb: { width: 84, height: 40, borderRadius: 8, overflow: 'hidden' },
  text: { flex: 1, minWidth: 0 },
  remove: { width: 48, height: 56, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
});
