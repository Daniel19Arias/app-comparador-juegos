import { appleTitle } from './SectionHeader';
import { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking, type PressableStateCallbackType } from 'react-native';
import upcomingJson from '../../data/upcoming.json';
import { fetchReleases } from '../services/releases';
import { dedupeNew, mergeUpcoming, parseUpcomingList, releaseFavorite, releaseStatus, type Release } from '../features/releases';
import { CoverArt } from './CoverArt';
import { STORE_NAMES } from '../theme/stores';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { Scrim } from './Plates';
import { StoreRow } from './StoreRow';
import { SectionHeader } from './SectionHeader';
import { useRouter } from 'expo-router';

const MANUAL = parseUpcomingList(upcomingJson);
const CARD_W = 200;
const MAX_PER_ROW = 12;

type PressState = PressableStateCallbackType & { hovered?: boolean };

function ReleaseCard({ r }: { r: Release }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const url = r.url ?? r.links?.[0]?.url;
  const status = releaseStatus(r);
  const store = r.store ? STORE_NAMES[r.store] : null;
  const body = (
    <>
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={r.imageUrl} title={r.title} size="md" />
        <Scrim />
        <Text style={[s.status, { fontFamily: fonts.display }]} numberOfLines={2}>{status}</Text>
      </View>
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>{r.title}</Text>
      {store && <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, paddingHorizontal: 4 }}>{store}</Text>}
    </>
  );
  if (!url) return <View style={{ width: CARD_W }}>{body}</View>;
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${status}. ${r.title}. Abre la página`}
      style={(st: PressState) => [
        { width: CARD_W, borderWidth: 1, borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      {body}
    </Pressable>
  );
}

function Row({ title, items }: { title: string; items: Release[] }) {
  const { colors } = useTheme();
  if (items.length === 0) return null;
  return (
    <View style={s.block}>
      <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }, APPLE && appleTitle]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.row}>
        {items.map((r) => <ReleaseCard key={r.key} r={r} />)}
      </ScrollView>
    </View>
  );
}

/** Filas deslizables del inicio: recién salidos y próximos lanzamientos (tiendas + lista manual). Sin datos, no se muestra nada. */
export function ReleasesRows() {
  const [stores, setStores] = useState<Release[] | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchReleases(ctrl.signal).then((r) => { if (!ctrl.signal.aborted) setStores(r); });
    return () => ctrl.abort();
  }, []);
  const recent = useMemo(() => dedupeNew(stores ?? [], MANUAL).slice(0, MAX_PER_ROW), [stores]);
  const upcoming = useMemo(() => mergeUpcoming(MANUAL, stores ?? []).filter((r) => r.releaseDate).slice(0, MAX_PER_ROW), [stores]);
  const router = useRouter();
  if (stores === null) return null;
  if (APPLE) {
    const rows = [...upcoming.slice(0, 3), ...recent.slice(0, 2)];
    if (rows.length === 0) return null;
    return (
      <View style={s.block}>
        <SectionHeader title="Novedades" action="Ver todo" onAction={() => router.push('/novedades')} />
        <View>
          {rows.map((r, i) => {
            const url = r.url ?? r.links?.[0]?.url;
            return (
              <StoreRow
                key={r.key}
                uri={r.imageUrl}
                title={r.title}
                subtitle={[releaseStatus(r), r.store ? STORE_NAMES[r.store] : null].filter(Boolean).join(' · ')}
                onPress={r.kind === 'new' ? () => router.push({ pathname: '/juego/[key]', params: { key: releaseFavorite(r).key } }) : url ? () => Linking.openURL(url) : undefined}
                label={`${releaseStatus(r)}. ${r.title}${r.kind === 'new' ? '. Abre la ficha' : url ? '. Abre la página' : ''}`}
                last={i === rows.length - 1}
              />
            );
          })}
        </View>
      </View>
    );
  }
  return (
    <>
      <Row title="Recién salidos" items={recent} />
      <Row title="Próximos lanzamientos" items={upcoming} />
    </>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  bleed: { marginHorizontal: -16 },
  row: { paddingHorizontal: 16, gap: 16 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  status: { position: 'absolute', left: 8, right: 8, bottom: 8, color: '#FFFFFF', fontSize: fontSize.sm, fontWeight: '800' },
  title: { fontSize: fontSize.md, fontWeight: '600', lineHeight: 22, marginTop: 8, paddingHorizontal: 4 },
});
