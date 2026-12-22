import { dealFichaKey, gameKeyer } from '../features/dealVariants';
import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Platform, StyleSheet, LayoutAnimation, type PressableStateCallbackType } from 'react-native';
import { dealStores, groupDeals, type Deal } from '../features/deals';
import { formatMoney, spokenBestPrice } from '../features/money';
import { CoverArt } from './CoverArt';
import { ANDROID, APPLE, IOS, useReducedMotion, useTheme, useDepth, fonts, fontSize, focusRing, focusVisible, UNDERLINE } from '../theme/tokens';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { STORE_NAMES } from '../theme/stores';
import { useGrid } from './useGrid';
import { Scrim, SavingTag, PricePlate, StoreChip } from './Plates';
import { CoverShelf } from './CoverShelf';
import { useRouter } from 'expo-router';
import { SectionHeader } from './SectionHeader';

type PressState = PressableStateCallbackType & { hovered?: boolean };

function DealCard({ deal, width }: { deal: Deal; width: number }) {
  const router = useRouter();
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const store = STORE_NAMES[deal.store];
  const narrow = width < 240;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(deal.title) } })}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${deal.title}. ${spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)}. Abre la ficha`}
      style={(st: PressState) => [
        { width, borderWidth: 1, borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={deal.imageUrl} title={deal.title} size="md" />
        <Scrim />
        <SavingTag pct={deal.discountPct} />
        <PricePlate text={formatMoney(deal.price, deal.currency)} label={spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)} narrow={narrow} />
        <StoreChip name={store} top={narrow} />
      </View>
      <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>{deal.title}</Text>
    </Pressable>
  );
}

/** Portada grande de la mejor oferta: precio y descuento bien visibles. */
function DealHero({ deal, slideWidth }: { deal: Deal; slideWidth: number }) {
  const router = useRouter();
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const { width } = useGrid();
  const [focused, setFocused] = useState(false);
  const store = STORE_NAMES[deal.store];
  const wide = width >= 640;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(deal.title) } })}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`Mejor oferta: ${deal.title}. ${spokenBestPrice(deal.price, deal.currency, store, deal.discountPct)}. Abre la ficha`}
      style={(st: PressState) => [
        { width: slideWidth, borderWidth: 1, borderRadius: radius.cover, borderColor: st.hovered || st.pressed || focused ? colors.focus : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <View style={[{ borderRadius: radius.cover }, APPLE && depth.card]}>
      <View style={[s.heroCover, { aspectRatio: wide ? 16 / 5 : 16 / 10, borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={deal.imageUrl} title={deal.title} size="lg" label={false} />
        <Scrim />
        <SavingTag pct={deal.discountPct} />
        <View style={s.heroText} pointerEvents="none">
          <Text style={[s.heroTitle, { fontFamily: fonts.display, fontSize: wide ? fontSize.xl : fontSize.lg }]} numberOfLines={2}>{deal.title}</Text>
          <Text style={[s.heroPrice, { fontFamily: fonts.display, fontSize: wide ? fontSize.xl : fontSize.lg }]}>
            {formatMoney(deal.price, deal.currency)}
            {deal.regularPrice != null && <Text style={s.heroRegular}>{'  '}{formatMoney(deal.regularPrice, deal.currency)}</Text>}
          </Text>
        </View>
        <StoreChip name={store} top={false} />
      </View>
      </View>
    </Pressable>
  );
}

const HERO_COUNT = 5;
const AUTOPLAY_MS = 6000;

/** Carrusel de las mejores ofertas: desliza, flechas y puntos; avanza solo (salvo «reducir movimiento» o si lo tocas). */
function DealCarousel({ deals }: { deals: Deal[] }) {
  const { colors, radius } = useTheme();
  const { inner } = useGrid();
  const ref = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = deals.length;
  const go = (i: number) => {
    const next = (i + count) % count;
    if (IOS && !reduced) LayoutAnimation.configureNext(LayoutAnimation.create(250, 'easeInEaseOut', 'opacity'));
    setIndex(next);
    ref.current?.scrollTo({ x: next * inner, animated: true });
  };
  const reducedSystem = useReducedMotion();
  const reduced = reducedSystem || (Platform.OS === 'web' && typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (count < 2 || paused || reduced || ANDROID) return; // Android: sin avance automático (evita redibujar cada 6 s)
    const id = setInterval(() => go(index + 1), AUTOPLAY_MS);
    return () => clearInterval(id);
  });
  const arrow = (label: string, glyph: string, onPress: () => void, side: 'left' | 'right') => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[s.arrow, side === 'left' ? { left: 8 } : { right: 8 }, APPLE ? { backgroundColor: 'transparent', borderRadius: 22 } : { borderRadius: radius.row }]}
    >
      {APPLE ? (
        <Glass intensity={60} style={s.arrowGlass}>
          <Icon symbol={side === 'left' ? 'chevron.left' : 'chevron.right'} glyph={glyph} size={16} color="#FFFFFF" weight="bold" />
        </Glass>
      ) : (
        <Text style={s.arrowText}>{glyph}</Text>
      )}
    </Pressable>
  );
  return (
    <View
      accessibilityRole="none"
      accessibilityLabel="Mejores ofertas, carrusel"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <View>
        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onMomentumScrollEnd={(e) => { if (IOS && !reduced) LayoutAnimation.configureNext(LayoutAnimation.create(250, 'easeInEaseOut', 'opacity')); setIndex(Math.round(e.nativeEvent.contentOffset.x / inner)); }}
          style={{ width: inner }}
        >
          {deals.map((d) => <DealHero key={d.key} deal={d} slideWidth={inner} />)}
        </ScrollView>
        {!APPLE && count > 1 && arrow('Oferta anterior', '‹', () => go(index - 1), 'left')}
        {!APPLE && count > 1 && arrow('Oferta siguiente', '›', () => go(index + 1), 'right')}
      </View>
      {count > 1 && (
        <View style={s.dots}>
          {deals.map((d, i) => (
            <Pressable
              key={d.key}
              onPress={() => go(i)}
              accessibilityRole="radio"
              aria-checked={i === index}
              accessibilityLabel={`Oferta ${i + 1} de ${count}`}
              style={s.dotHit}
            >
              <View style={[s.dot, { backgroundColor: i === index ? colors.text : colors.border }, APPLE && i === index && { width: 22 }]} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/** Chip de filtro por tienda: texto, sin cajas de color. */
function StoreFilter({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Ofertas de ${label}`}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderWidth: 1, borderRadius: radius.row, borderColor: active ? colors.text : colors.border }}
    >
      <Text style={{ color: active ? colors.text : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: active ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );
}

const FIRST_PAGE = 8;

/** Inicio: mejor oferta en grande, filtro por tienda y rejilla de ofertas con el descuento a la vista. */
export function DealsSection({ deals }: { deals: Deal[] | null }) {
  const { colors, radius } = useTheme();
  const { cellWidth, gap, inner, width } = useGrid();
  const router = useRouter();
  const [store, setStore] = useState<string>('all');
  const [all, setAll] = useState(false);
  // Mientras cargan, se reserva el hueco del carrusel para que lo de abajo no salte al llegar los datos.
  if (deals === null) return <View accessibilityElementsHidden style={[s.block, { minHeight: 56 + inner / (width >= 640 ? 3.2 : 1.6) }]}><View style={{ height: inner / (width >= 640 ? 3.2 : 1.6), marginTop: 36, borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }} /></View>;
  if (deals.length === 0) return null;
  const games = groupDeals(deals); // una sola tarjeta por juego
  const heroes = [...games.filter((d) => d.imageUrl), ...games.filter((d) => !d.imageUrl)].slice(0, HERO_COUNT);
  const keyOf = gameKeyer(deals.map((d) => d.title));
  const heroKeys = new Set(heroes.map((d) => keyOf(d.title)));
  const stores = [...new Set(deals.map((d) => d.store))];
  const filtered = (store === 'all' ? games : groupDeals(deals.filter((d) => d.store === store))).filter((d) => !heroKeys.has(keyOf(d.title)));
  const shown = all ? filtered : filtered.slice(0, FIRST_PAGE);
  return (
    <View style={s.block}>
      {APPLE ? (
        <SectionHeader title="Mejores ofertas" action={filtered.length > 0 ? 'Ver todo' : undefined} onAction={() => router.push('/ofertas')} />
      ) : (
        <Text accessibilityRole="header" aria-level={2} style={[s.sectionTitle, { color: colors.text, fontFamily: fonts.display }]}>Mejores ofertas</Text>
      )}
      <DealCarousel deals={heroes} />
      {APPLE && filtered.length > 0 && (
        <CoverShelf
          items={filtered.slice(0, 10).map((d, i) => ({
            key: d.key,
            uri: d.imageUrl,
            title: d.title,
            price: formatMoney(d.price, d.currency),
            tag: `-${d.discountPct}%`,
            meta: i === 0 && d.discountPct >= 50 ? `Mayor descuento · ${dealStores(d)}` : dealStores(d),
            label: `${d.title}. ${spokenBestPrice(d.price, d.currency, STORE_NAMES[d.store], d.discountPct)}. Abre la ficha`,
            onPress: () => router.push({ pathname: '/juego/[key]', params: { key: dealFichaKey(d.title) } }),
          }))}
        />
      )}
      {!APPLE && stores.length > 1 && (
        <View style={s.chips}>
          <StoreFilter label="Todas" active={store === 'all'} onPress={() => { setStore('all'); setAll(false); }} />
          {stores.map((id) => (
            <StoreFilter key={id} label={STORE_NAMES[id]} active={store === id} onPress={() => { setStore(id); setAll(false); }} />
          ))}
        </View>
      )}
      {!APPLE && <View style={[s.grid, { gap }]}>
        {shown.map((d) => <DealCard key={d.key} deal={d} width={cellWidth} />)}
      </View>}
      {!APPLE && filtered.length > shown.length && (
        <Pressable onPress={() => setAll(true)} accessibilityRole="button" accessibilityLabel={`Ver ${filtered.length - shown.length} ofertas más`} style={s.more}>
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Ver {filtered.length - shown.length} más</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  block: { width: '100%', gap: 12 },
  sectionTitle: { fontSize: fontSize.lg, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  more: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  arrow: { position: 'absolute', top: '50%', marginTop: -22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.55)' },
  arrowGlass: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: '#FFFFFF', fontSize: 28, lineHeight: 30, fontWeight: '700' },
  dots: { flexDirection: 'row', justifyContent: 'center', marginTop: 4 },
  dotHit: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  heroCover: { width: '100%', overflow: 'hidden' },
  heroText: { position: 'absolute', left: 12, right: 12, bottom: 12, gap: 4 },
  heroTitle: { color: '#FFFFFF', fontWeight: '800' },
  heroPrice: { color: '#FFFFFF', fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroRegular: { fontSize: fontSize.sm, fontWeight: '400', textDecorationLine: 'line-through', opacity: 0.8 },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.md, fontWeight: '600', lineHeight: 22, height: 44, marginTop: 8, paddingHorizontal: 4 },
});
