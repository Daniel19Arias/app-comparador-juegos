import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking, useWindowDimensions, type PressableStateCallbackType } from 'react-native';
import { useRouter } from 'expo-router';
import upcomingJson from '../data/upcoming.json';
import { useAppearance } from '../src/features/appearance';
import { matchesTopics, topicWords } from '../src/features/appearanceCore';
import { fetchReleases } from '../src/services/releases';
import { dedupeNew, mergeUpcoming, parseUpcomingList, releaseFavorite, releaseStatus, type Release } from '../src/features/releases';
import { pickFeatured, reasonText, type Profile } from '../src/features/featured';
import { useFavorites, useProfile } from '../src/features/useStoredState';
import { formatMoney } from '../src/features/money';
import { STORE_NAMES } from '../src/theme/stores';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, APPLE, WEB_APP } from '../src/theme/tokens';
import { NewsPage } from '../src/web';
import { CoverArt } from '../src/components/CoverArt';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../src/components/useGrid';
import { releaseCountdown } from '../src/features/sales';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { StoreRow } from '../src/components/StoreRow';
import { FavoriteButton } from '../src/components/FavoriteButton';
import { useAndroidBack } from '../src/lib/useAndroidBack';
import { DateTile } from '../src/components/DateTile';
import { appleTitle } from '../src/components/SectionHeader';

const MANUAL = parseUpcomingList(upcomingJson);

type Favs = ReturnType<typeof useFavorites>;

function Item({ r, favs }: { r: Release; favs: Favs }) {
  const router = useRouter();
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const store = r.store ? STORE_NAMES[r.store] : null;
  const status = r.kind === 'upcoming' || r.store === null ? releaseStatus(r) : null;
  const countdown = r.kind === 'upcoming' ? releaseCountdown(r.releaseDate, r.confirmed) : null;
  const sub = [status, r.platforms.join(', ') || null, store].filter(Boolean).join(', ');
  const price = r.price != null && r.currency ? formatMoney(r.price, r.currency) : null;
  if (APPLE) {
    const first = r.links?.[0]?.url ?? r.url ?? null;
    const detail = [status, r.platforms.join(', ') || null, store].filter(Boolean).join(' · ');
    const fav = releaseFavorite(r);
    const cd = countdown ? countdown.charAt(0).toUpperCase() + countdown.slice(1) : null;
    return (
      <StoreRow
        uri={r.imageUrl}
        thumb={!r.imageUrl && r.kind === 'upcoming' ? <DateTile iso={r.releaseDate} confirmed={r.confirmed} /> : undefined}
        title={r.title}
        subtitle={(cd ? `${cd}\n${detail.replace(/^Sale el /, '')}` : detail) || undefined}
        action={price ?? (first || r.kind === 'new' ? 'Ver' : null)}
        // Ya a la venta: a su ficha, que compara todas las tiendas. Sin salir todavía: a la página de la tienda.
        onPress={r.kind === 'new' ? () => router.push({ pathname: '/juego/[key]', params: { key: fav.key } }) : first ? () => Linking.openURL(first) : undefined}
        label={`${r.title}${detail ? `. ${detail}` : ''}${price ? `. ${price}` : ''}${r.kind === 'new' ? '. Abre la ficha' : first ? '. Abre la tienda' : ''}`}
        trailing={<FavoriteButton active={favs.has(fav.key)} onPress={() => favs.toggle(fav)} />}
      />
    );
  }
  const body = (
    <>
      <View style={[s.thumb, { borderRadius: radius.row, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={r.imageUrl} title={r.title} size="sm" />
      </View>
      <View style={s.text}>
        <Text numberOfLines={2} style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '600' }}>{r.title}</Text>
        {sub ? <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 }}>{sub}</Text> : null}
        {countdown ? <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '700', lineHeight: 18 }}>{countdown.charAt(0).toUpperCase() + countdown.slice(1)}</Text> : null}
        {r.note ? <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 }}>{r.note}</Text> : null}
      </View>
      {price && <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.md, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{price}</Text>}
    </>
  );
  if (r.links?.length) {
    return (
      <View style={[s.itemCol, { borderColor: colors.border, borderRadius: radius.row }]}>
        <View style={s.itemRow}>{body}</View>
        <View style={s.links}>
          {r.links.map((l) => (
            <Pressable
              key={l.url}
              onPress={() => Linking.openURL(l.url)}
              accessibilityRole="link"
              accessibilityLabel={`${r.title} en ${l.label}. Abre la tienda`}
              style={[s.linkBtn, { borderColor: colors.border, borderRadius: radius.row }]}
            >
              <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{l.label} ›</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }
  if (!r.url) return <View style={[s.item, { borderColor: colors.border, borderRadius: radius.row }]}>{body}</View>;
  const url = r.url;
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${r.title}${sub ? `. ${sub}` : ''}${price ? `. ${price}` : ''}. Abre la tienda`}
      style={(st: PressableStateCallbackType & { hovered?: boolean }) => [
        s.item,
        { borderColor: st.hovered || st.pressed || focused ? colors.focus : colors.border, borderRadius: radius.row },
        focusRing(colors.focus, focused),
      ]}
    >
      {body}
    </Pressable>
  );
}

const EMPTY_PROFILE: Profile = { favorites: [], alerts: [], searches: [] };

/** Juego destacado: el que más encaja con lo que el usuario guarda o busca; si no, el más esperado. */
function Hero({ r, reason, favs }: { r: Release; reason: string; favs: Favs }) {
  const { colors, radius } = useTheme();
  const { width } = useWindowDimensions();
  const row = width >= 700; // pantalla ancha: imagen a la izquierda y texto a la derecha
  const status = r.kind === 'upcoming' || r.store === null ? releaseStatus(r) : null;
  const sub = [status, r.platforms.join(', ') || null, r.store ? STORE_NAMES[r.store] : null].filter(Boolean).join(', ');
  const price = r.price != null && r.currency ? formatMoney(r.price, r.currency) : null;
  const links = r.links?.length ? r.links : r.url ? [{ label: r.store ? STORE_NAMES[r.store] : 'Ver tienda', url: r.url }] : [];
  if (APPLE) {
    const fav = releaseFavorite(r);
    const cd = r.kind === 'upcoming' ? releaseCountdown(r.releaseDate, r.confirmed) : null;
    return (
      <View accessibilityLabel={`Destacado: ${r.title}`} style={[s.aHero, { backgroundColor: colors.surface }]}>
        <View style={[s.aBanner, { backgroundColor: colors.surfaceAlt }]}>
          <CoverArt uri={r.imageUrl} title={r.title} size="lg" />
          {cd && <View style={s.aPill}><Text style={s.aPillText}>{cd.charAt(0).toUpperCase() + cd.slice(1)}</Text></View>}
        </View>
        <View style={s.aBody}>
          <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: 12, fontWeight: '800', letterSpacing: 0.6 }}>{reason.toUpperCase()}</Text>
          <Text accessibilityRole="header" aria-level={2} style={{ color: colors.text, fontFamily: fonts.display, fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: -0.5 }}>{r.title}</Text>
          {sub ? <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, lineHeight: 20 }}>{sub}</Text> : null}
          {price ? <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '800' }}>{price}</Text> : null}
          <View style={s.links}>
            {links.map((l) => (
              <Pressable key={l.url} onPress={() => Linking.openURL(l.url)} accessibilityRole="link" accessibilityLabel={`${r.title} en ${l.label}. Abre la tienda`} style={[s.aBtn, { backgroundColor: colors.accentFill }]}>
                <Text style={{ color: '#FFFFFF', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '800' }}>{l.label}</Text>
              </Pressable>
            ))}
            <View style={{ borderRadius: 22, backgroundColor: colors.surfaceAlt }}>
              <FavoriteButton active={favs.has(fav.key)} onPress={() => favs.toggle(fav)} notch={colors.surfaceAlt} color={colors.focus} label={favs.has(fav.key) ? 'En favoritos' : 'Seguir'} />
            </View>
          </View>
        </View>
      </View>
    );
  }
  return (
    <View accessibilityLabel={`Destacado: ${r.title}`} style={[s.hero, row && s.heroRow, { borderColor: colors.focus, borderRadius: radius.row, backgroundColor: colors.surface }]}>
      <View style={[s.heroImg, row && s.heroImgRow, !r.imageUrl && (row ? s.heroStripeRow : s.heroStripe), { backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={r.imageUrl} title={r.title} size="lg" />
      </View>
      <View style={[s.heroBody, row && s.heroBodyRow]}>
        <Text accessibilityRole="header" aria-level={3} style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700' }}>{r.title}</Text>
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{reason}</Text>
        {sub ? <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 }}>{sub}</Text> : null}
        {r.note ? <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, lineHeight: 18 }}>{r.note}</Text> : null}
        {price ? <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{price}</Text> : null}
        <View style={s.links}>
          {links.map((l) => (
            <Pressable
              key={l.url}
              onPress={() => Linking.openURL(l.url)}
              accessibilityRole="link"
              accessibilityLabel={`${r.title} en ${l.label}. Abre la tienda`}
              style={[s.linkBtn, { borderColor: colors.focus, borderRadius: radius.row }]}
            >
              <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{l.label} ›</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

function AppNews() {
  const { colors } = useTheme();
  const router = useRouter();
  const [stores, setStores] = useState<Release[] | null>(null);
  const [backFocused, setBackFocused] = useState(false);
  const profile = useProfile();
  const favs = useFavorites();
  useAndroidBack(() => { router.navigate({ pathname: '/', params: { fav: '0' } }); return true; });

  useEffect(() => {
    const ctrl = new AbortController();
    fetchReleases(ctrl.signal).then((r) => { if (!ctrl.signal.aborted) setStores(r); });
    return () => ctrl.abort();
  }, []);

  const ap = useAppearance();
  const words = useMemo(() => topicWords(ap), [ap]);
  const keep = useCallback((r: Release) => matchesTopics([r.title, ...(r.aliases ?? [])], words), [words]);
  const allUpcoming = useMemo(() => mergeUpcoming(MANUAL, stores ?? []).filter(keep), [stores, keep]);
  const allRecent = useMemo(() => dedupeNew(stores ?? [], MANUAL).filter(keep), [stores, keep]);
  // El destacado espera a tener tiendas y perfil para no cambiar de juego al cargar; no se repite en las listas.
  const featured = useMemo(
    () => (stores === null || profile === null ? null : pickFeatured([...allUpcoming, ...allRecent], profile ?? EMPTY_PROFILE)),
    [stores, profile, allUpcoming, allRecent],
  );
  const upcoming = useMemo(() => allUpcoming.filter((r) => r.key !== featured?.release.key), [allUpcoming, featured]);
  const recent = useMemo(() => allRecent.filter((r) => r.key !== featured?.release.key), [allRecent, featured]);
  const filtering = words.length > 0;
  const storeNewCount = useMemo(() => dedupeNew(stores ?? []).length, [stores]);
  const muted = { color: colors.textMuted, fontFamily: fonts.body };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]}>
      {APPLE ? (
        <ScreenHeader title="Novedades" />
      ) : (
        <>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onFocus={(e) => setBackFocused(focusVisible(e))}
        onBlur={() => setBackFocused(false)}
        accessibilityRole="button"
        accessibilityLabel="Volver a la búsqueda"
        style={[s.back, focusRing(colors.focus, backFocused)]}
      >
        <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>‹ Volver</Text>
      </Pressable>
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Novedades</Text>
        </>
      )}
      {featured && profile && <Hero favs={favs} r={featured.release} reason={reasonText(featured, profile)} />}

      <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }, APPLE && appleTitle]}>Próximos lanzamientos</Text>
      {upcoming.length === 0 ? <Text style={[s.note, muted]}>No hay próximos lanzamientos por ahora.</Text> : upcoming.map((r) => <Item key={r.key} r={r} favs={favs} />)}

      <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }, APPLE && appleTitle]}>Recién salidos</Text>
      {recent.map((r) => <Item key={r.key} r={r} favs={favs} />)}
      {stores === null ? (
        <Text style={[s.note, muted]}>Cargando…</Text>
      ) : filtering && recent.length === 0 && upcoming.length === 0 ? (
        <Text style={[s.note, muted]}>Ninguna novedad coincide con tus temas. Cámbialos en Ajustes, en «Novedades a tu gusto».</Text>
      ) : storeNewCount === 0 ? (
        <Text style={[s.note, muted]}>Todavía no hay datos de nuevos lanzamientos de las tiendas. Se actualizan una vez al día.</Text>
      ) : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 48 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginTop: 8 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 8 },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 4 },
  item: { minHeight: 64, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, marginBottom: 8 },
  itemCol: { borderWidth: 1, padding: 8, marginBottom: 8, gap: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  aHero: { borderRadius: 18, overflow: 'hidden', marginTop: 16 },
  aBanner: { width: '100%', aspectRatio: 16 / 9 },
  aPill: { position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  aPillText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  aBody: { padding: 16, gap: 6 },
  aBtn: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  hero: { borderWidth: 1, marginTop: 16, overflow: 'hidden' },
  heroStripe: { aspectRatio: undefined, height: 10 },
  heroStripeRow: { width: 10, aspectRatio: undefined, height: 'auto', alignSelf: 'stretch' },
  heroImg: { width: '100%', aspectRatio: 2.1, maxHeight: 200 },
  heroBody: { padding: 12, gap: 4 },
  heroRow: { flexDirection: 'row', alignItems: 'stretch' },
  heroImgRow: { width: '42%', aspectRatio: 16 / 9, maxHeight: undefined },
  heroBodyRow: { flex: 1, padding: 20, gap: 8, justifyContent: 'center' },
  linkBtn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 12, justifyContent: 'center' },
  thumb: { width: 112, aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
});

export default function News() {
  return WEB_APP ? <NewsPage /> : <AppNews />;
}
