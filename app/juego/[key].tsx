import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, View, Text, Pressable, StyleSheet, Linking, Platform, type PressableStateCallbackType } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { trackedKeys } from '../../src/features/staticGames';
import type { Offer } from '../../src/stores/types';
import { compareGame } from '../../src/services/compare';
import { recallGame } from '../../src/services/gameStore';
import { findGameForKey, type GameResult } from '../../src/services/grouping';
import { fetchPriceHistory } from '../../src/services/priceHistory';
import { bestOverTime, historyCurrency, historyStats, historyVerdict, isHistoricLow, lowestWithin, saleStats, storeHistory, withLivePrices, type HistoryPoint } from '../../src/features/priceHistory';
import { gameTitleTag } from '../../src/features/seo';
import { TrackButton } from '../../src/components/TrackButton';
import { DetailSkeleton } from '../../src/components/DetailSkeleton';
import { GameHero } from '../../src/components/GameHero';
import { AppHeader } from '../../src/components/AppHeader';
import { PriceStats } from '../../src/components/PriceStats';
import { ShareButton } from '../../src/components/ShareButton';
import { PriceAlertBox } from '../../src/components/PriceAlertBox';
import { OtherCountries } from '../../src/components/OtherCountries';
import { TrailerSection } from '../../src/components/TrailerSection';
import { OwnedButton } from '../../src/components/OwnedButton';
import { useAlerts, useCountry, useFavorites, useOwned } from '../../src/features/useStoredState';
import { formatMoney, spokenMoney } from '../../src/features/money';
import { STORE_NAMES, STORE_KIND, STORE_KIND_LABEL } from '../../src/theme/stores';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, ANDROID, APPLE, useDepth, useReducedMotion } from '../../src/theme/tokens';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../../src/components/useGrid';
import { TAB_BAR_SPACE } from '../../src/components/GlassTabBar';
import { Gold, goldGlow } from '../../src/components/Gold';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from '../../src/components/Icon';
import { VerdictCard } from '../../src/components/VerdictCard';
import { buyVerdict } from '../../src/features/verdict';
import { StickyBuy } from '../../src/components/StickyBuy';
import { StoreLogo } from '../../src/components/StoreLogo';
import { DealVersions, useOtherVersions } from '../../src/components/DealVersions';
import { InstantGamingLink } from '../../src/components/InstantGamingLink';
import { ShareChannels } from '../../src/components/ShareChannels';
import { gameShareParts } from '../../src/features/shareLinks';
import { gameFaq } from '../../src/features/faq';
import { madridDate } from '../../src/lib/tz';
import { shortDate } from '../../src/features/freshness';

const CHART_H = 132;

/** Gráfico en escalones: el precio se mantiene hasta el siguiente cambio. Eje desde cerca del mínimo para que se vea la bajada. */
function PriceChart({ series, currency, checkedNow }: { series: { at: number; price: number }[]; currency: string; /** El precio de hoy se acaba de ver en las tiendas: la línea llega hasta hoy. */ checkedNow: boolean }) {
  const { colors } = useTheme();
  const max = Math.max(...series.map((p) => p.price));
  const min = Math.min(...series.map((p) => p.price));
  const last = series[series.length - 1];
  const drop = Math.round(((max - last.price) / max) * 100);
  const floor = min - (max - min) * 0.35;
  const y = (price: number) => Math.max(0.06, (price - floor) / (max - floor));
  // Ancho proporcional al tiempo que dura cada precio, con un mínimo para que los cambios seguidos se vean.
  const end = Math.max(Date.now(), last.at);
  const total = Math.max(end - series[0].at, 1);
  const weights = series.map((p, i) => Math.max(((series[i + 1]?.at ?? end) - p.at) / total, 0.1));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const date = (at: number) => madridDate(at, { day: 'numeric', month: 'short', year: '2-digit' });
  const endLabel = checkedNow ? 'hoy' : date(last.at);
  const label = { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontVariant: ['tabular-nums' as const] };
  return (
    <View
      accessible
      accessibilityLabel={`Historial del mejor precio, del ${date(series[0].at)} al ${checkedNow ? 'día de hoy' : date(last.at)}: de ${spokenMoney(series[0].price, currency)} a ${spokenMoney(last.price, currency)}, máximo ${spokenMoney(max, currency)}, mínimo ${spokenMoney(min, currency)}`}
      style={s.chartBox}
    >
      <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.xxl, lineHeight: 44, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{formatMoney(last.price, currency)}</Text>
      {drop > 0 && (
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, marginBottom: 12 }}>
          {drop} % por debajo del máximo ({formatMoney(max, currency)})
        </Text>
      )}
      <View style={[s.chart, { height: CHART_H + 26 }]}>
        {series.map((p, i) => {
          const isMin = p.price === min;
          return (
            <View key={`${p.at}-${i}`} style={{ flex: weights[i], height: '100%', justifyContent: 'flex-end' }}>
              <GrowBar index={i} style={{ height: y(p.price) * CHART_H, backgroundColor: isMin ? colors.signal : colors.surfaceAlt, borderTopWidth: 3, borderTopColor: isMin ? colors.onSignal : colors.text, overflow: 'hidden', borderTopLeftRadius: APPLE ? 6 : 0, borderTopRightRadius: APPLE ? 6 : 0 }}>
                {APPLE && <LinearGradient pointerEvents="none" colors={isMin ? ['rgba(255,255,255,0.4)', 'rgba(120,70,0,0.2)'] : ['rgba(255,255,255,0.14)', 'rgba(0,0,0,0.25)']} style={StyleSheet.absoluteFill} />}
              </GrowBar>
              {(() => {
                const inside = weights[i] / wsum >= 0.2; // en tramos estrechos el precio va encima de la barra
                return (
                  <Text
                    style={{
                      position: 'absolute',
                      // El último tramo puede ser muy estrecho (el precio de hoy): su etiqueta crece hacia la izquierda.
                      ...(inside || i < series.length - 1 ? { left: inside ? 8 : 0 } : { right: 0 }), bottom: inside ? 8 : y(p.price) * CHART_H + 6,
                      color: inside && isMin ? colors.onSignal : colors.text, fontFamily: fonts.display, fontSize: fontSize.sm, fontWeight: '800',
                      fontVariant: ['tabular-nums'], ...(Platform.OS === 'web' ? ({ whiteSpace: 'nowrap' } as object) : {}),
                    }}
                  >
                    {formatMoney(p.price, currency)}
                  </Text>
                );
              })()}
            </View>
          );
        })}
      </View>
      <View style={s.axis}>
        <Text style={label}>{date(series[0].at)}</Text>
        <Text style={label}>{endLabel}</Text>
      </View>
    </View>
  );
}

/** Barra del gráfico que crece desde abajo al aparecer (solo iPhone), escalonada por `index`. */
function GrowBar({ index, style, children }: { index: number; style: object; children?: ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(APPLE ? 0 : 1)).current;
  useEffect(() => {
    if (!APPLE) return;
    if (reduced) { v.setValue(1); return; }
    Animated.spring(v, { toValue: 1, delay: 150 + Math.min(index, 8) * 70, useNativeDriver: true, speed: 9, bounciness: 7 }).start();
  }, [v, index, reduced]);
  if (!APPLE) return <View style={style}>{children}</View>;
  return <Animated.View style={[style, { transformOrigin: 'bottom', transform: [{ scaleY: v }] }]}>{children}</Animated.View>;
}

/** Aviso: el juego está en su precio más bajo registrado. */
function LowBanner({ since }: { since: number }) {
  const { colors, radius } = useTheme();
  return (
    <View accessible accessibilityRole="summary" style={[s.lowBanner, { backgroundColor: colors.signal, borderRadius: radius.row }, goldGlow]}>
      <Gold radius={radius.row} />
      <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '800' }}>Mínimo histórico</Text>
      <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: fontSize.sm, marginTop: 2 }}>
        Nunca ha estado más barato desde que seguimos su precio ({madridDate(since, { day: 'numeric', month: 'short', year: '2-digit' })}).
      </Text>
    </View>
  );
}

function OfferRow({ offer, best }: { offer: Offer; best: boolean }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const store = STORE_NAMES[offer.store];
  const priced = offer.price != null;
  const pct = priced && offer.regularPrice != null && offer.regularPrice > (offer.price as number) ? Math.round((1 - (offer.price as number) / offer.regularPrice) * 100) : null;
  const fg = best ? colors.onSignal : colors.text;
  return (
    <Pressable
      onPress={() => Linking.openURL(offer.url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${store}, ${STORE_KIND_LABEL[STORE_KIND[offer.store]].toLowerCase()}${best ? ', mejor precio' : ''}, ${priced ? spokenMoney(offer.price as number, offer.currency) : 'precio no disponible'}${pct != null && pct >= 1 ? `, ${pct} % menos` : ''}. Abre la tienda`}
      style={(st: PressableStateCallbackType & { hovered?: boolean }) => [
        s.row,
        {
          borderBottomColor: colors.border,
          borderRadius: radius.row,
          backgroundColor: best ? colors.signal : st.hovered || st.pressed ? colors.surfaceAlt : 'transparent',
        },
        APPLE && { borderBottomWidth: 0, marginBottom: 2 },
        APPLE && best && goldGlow,
        focusRing(colors.focus, focused),
      ]}
    >
      {best && <Gold radius={radius.row} />}
      <View style={s.rowLeft}>
      {APPLE && (
        <View style={s.storeDot}>
          <StoreLogo store={offer.store} size={36} radius={10} />
        </View>
      )}
      <View style={s.rowName}>
        <Text style={{ color: fg, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '800' }}>{store}</Text>
        {best && <Text style={{ color: fg, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '700' }}>Mejor precio</Text>}
        <Text style={{ color: best ? colors.onSignal : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>{STORE_KIND_LABEL[STORE_KIND[offer.store]]}</Text>
      </View>
      </View>
      <View style={s.rowEnd}>
        <Text style={{ color: fg, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'right' }}>
          {priced ? formatMoney(offer.price as number, offer.currency) : 'No disponible'}
        </Text>
        {pct != null && pct >= 1 && (
          <Text style={{ color: best ? colors.onSignal : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, textAlign: 'right' }}>
            <Text style={{ textDecorationLine: 'line-through' }}>{formatMoney(offer.regularPrice as number, offer.currency)}</Text>{`  -${pct}%`}
          </Text>
        )}
        <Text style={{ color: best ? colors.onSignal : colors.focus, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Abrir ›</Text>
      </View>
    </Pressable>
  );
}

/** Exportación estática: una página prerenderizada por cada juego seguido (el resto cae a la plantilla `[key]`). */
export function generateStaticParams() {
  return trackedKeys().map((key) => ({ key }));
}

export default function GameDetail() {
  const { key: rawKey } = useLocalSearchParams<{ key: string }>();
  const key = decodeURIComponent(String(rawKey ?? ''));
  const { colors, radius } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const alerts = useAlerts(country);
  const owned = useOwned();
  const favs = useFavorites();
  const [game, setGame] = useState<GameResult | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [backFocused, setBackFocused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!key) { setState('missing'); return; }
    const ctrl = new AbortController();
    const loadHistory = (g: GameResult) =>
      fetchPriceHistory([g.title, ...g.offers.map((o) => o.gameTitle)], country, ctrl.signal).then((h) => { if (!ctrl.signal.aborted) setHistory(h); });
    // Venimos de una búsqueda: la ficha se abre al instante con las mismas ofertas de la tarjeta.
    const known = recallGame(key);
    if (known) {
      setGame(known);
      setState('ready');
      void loadHistory(known);
      return () => ctrl.abort();
    }
    setState('loading');
    compareGame(key, country, ctrl.signal)
      .then((r) => {
        const g = findGameForKey(r.games, key);
        setGame(g);
        setState(g ? 'ready' : 'missing');
        if (g) void loadHistory(g);
      })
      .catch(() => { if (!ctrl.signal.aborted) setState('missing'); });
    return () => ctrl.abort();
  }, [key, country]);

  // Título de la pestaña (y de lo que indexan los buscadores que ejecutan JS) según el juego.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const prev = document.title;
    if (game) document.title = gameTitleTag(game.title, game.best?.price != null ? formatMoney(game.best.price, game.best.currency) : null);
    return () => { document.title = prev; };
  }, [game]);

  // Último cambio GUARDADO y, encima, los precios que vemos ahora en las tiendas.
  const lastRecorded = history.length > 0 ? history[history.length - 1].at : null;
  const merged = useMemo(() => (game ? withLivePrices(history, game.offers, Date.now()) : history), [history, game]);
  const checkedNow = merged.length > history.length;
  const currency = useMemo(() => historyCurrency(merged), [merged]);
  const series = useMemo(() => (currency ? bestOverTime(merged, currency) : []), [merged, currency]);
  const stats = useMemo(() => historyStats(series), [series]);

  const periods = useMemo(() => {
    const now = Date.now();
    return [
      { label: 'Último año', low: lowestWithin(series, 365, now) },
      { label: 'Últimos 3 meses', low: lowestWithin(series, 90, now) },
    ].filter((x): x is { label: string; low: { price: number; at: number } } => x.low != null);
  }, [series]);
  const sales = useMemo(() => saleStats(series), [series]);
  const perStore = useMemo(() => (currency ? storeHistory(merged, currency) : []), [merged, currency]);

  const verdict = useMemo(
    () => (game?.best ? buyVerdict({ price: game.best.price, currency: game.best.currency, regularPrice: game.best.regularPrice ?? null, stats, historyCurrency: currency, drops: sales?.drops ?? null }) : null),
    [game, stats, currency, sales],
  );
  const faq = useMemo(() => (game ? gameFaq(game.title, game.offers, game.best, stats, currency, series.length > 0 ? series[0].at : null) : []), [game, stats, currency, series]);
  const otherVersions = useOtherVersions(game?.title, country, game?.offers ?? []);
  const historicLow = game?.best ? isHistoricLow(stats, game.best.price, game.best.currency, currency) : false;

  const alertBox = game && !owned.isOwned(game.key) ? <PriceAlertBox game={game} current={alerts.get(game.key)} onSet={alerts.set} onClear={() => alerts.clear(game.key)} /> : null;
  const text = { color: colors.text, fontFamily: fonts.body };
  const muted = { color: colors.textMuted, fontFamily: fonts.body };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    {APPLE && game && <StickyBuy title={game.title} best={game.best} visible={scrolled} />}
    <Animated.ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]}
      scrollEventThrottle={ANDROID ? 100 : 16}
      onScroll={APPLE ? Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: Platform.OS !== 'web', listener: (e: { nativeEvent: { contentOffset: { y: number } } }) => { const y = e.nativeEvent.contentOffset.y; setScrolled((was) => (was ? y > 220 : y > 300)); } }) : undefined}
    >
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onFocus={(e) => setBackFocused(focusVisible(e))}
        onBlur={() => setBackFocused(false)}
        accessibilityRole="button"
        accessibilityLabel="Volver a la búsqueda"
        style={[s.back, APPLE && s.backApple, APPLE && { backgroundColor: colors.surface }, focusRing(colors.focus, backFocused)]}
      >
        {APPLE ? (
          <Icon symbol="chevron.left" glyph="‹" size={18} color={colors.focus} weight="bold" />
        ) : (
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>‹ Volver</Text>
        )}
      </Pressable>

      {state === 'loading' && <DetailSkeleton />}
      {state === 'missing' && (
        <View>
          <Text style={[s.note, muted]}>No hemos podido cargar este juego. Puede ser un fallo de conexión o que ya no esté disponible.</Text>
          <Pressable
            onPress={() => router.replace('/')}
            accessibilityRole="button"
            accessibilityLabel="Volver a buscar"
            style={[s.retry, { borderColor: colors.border, borderRadius: radius.row }]}
          >
            <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Volver a buscar</Text>
          </Pressable>
        </View>
      )}

      {game && state === 'ready' && (
        <>
          {APPLE ? (
            <AppHeader game={game} historicLow={historicLow} favorite={favs.has(game.key)} onToggleFavorite={() => favs.toggleGame(game)} />
          ) : (
            <>
              <GameHero game={game} historicLow={historicLow} />
              {historicLow && stats && <LowBanner since={series[0].at} />}
              <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{game.title}</Text>
            </>
          )}
          {APPLE && historicLow && stats && <LowBanner since={series[0].at} />}
          {APPLE && <View style={{ marginTop: 14 }}><PriceStats game={game} lowest={stats?.lowest ?? null} lowestCurrency={currency} /></View>}
          {verdict && <VerdictCard verdict={verdict} />}

          <View style={APPLE ? s.actions : undefined}>
          <ShareButton
            gameKey={game.key}
            title={game.title}
            priceText={game.best?.price != null ? formatMoney(game.best.price, game.best.currency) : null}
            storeName={game.best ? STORE_NAMES[game.best.store] : null}
            fill={APPLE}
          />

          <OwnedButton
            fill={APPLE}
            title={game.title}
            owned={owned.isOwned(game.key)}
            onToggle={() => {
              // Al marcarlo como tenido, su aviso ya no tiene sentido.
              if (!owned.isOwned(game.key) && alerts.get(game.key)) alerts.clear(game.key);
              owned.toggle(game.key);
            }}
          />

          </View>

          <View style={{ marginTop: 8 }}>
            <ShareChannels
              label={game.title}
              part={gameShareParts(game.title, game.best?.price != null ? formatMoney(game.best.price, game.best.currency) : null, game.best ? game.best.store : null, game.key)}
            />
          </View>

          {!APPLE && alertBox}

          <Section title="Dónde comprarlo">
            {game.offers.map((o) => (
              <OfferRow key={`${o.store}-${o.storeGameId}`} offer={o} best={o === game.best} />
            ))}
            <InstantGamingLink title={game.title} />
          </Section>

          {otherVersions.length > 0 && (
            <Section title="Otras versiones en oferta">
              <DealVersions versions={otherVersions} />
            </Section>
          )}

          {APPLE && alertBox}

          <Section title="En otros países">
            <OtherCountries game={game} />
          </Section>

          <TrailerSection steamAppId={game.offers.find((o) => o.store === 'steam')?.storeGameId ?? null} title={game.title} />

          <Section title="Historial de precios">
          {stats && currency ? (
            <>
              <PriceChart series={series} currency={currency} checkedNow={checkedNow} />
              {lastRecorded != null && (
                <Text style={[s.note, muted]}>
                  {checkedNow
                    ? `Último cambio de precio registrado: ${shortDate(lastRecorded)}. La gráfica incluye el precio que vemos hoy en las tiendas.`
                    : `Último punto registrado: ${shortDate(lastRecorded)}. No tenemos el precio de hoy para añadirlo.`}
                </Text>
              )}
              <Text style={[s.note, text]}>
                {historyVerdict(stats) === 'at-low'
                  ? 'Ahora está en su precio más bajo registrado.'
                  : `Mínimo registrado: ${formatMoney(stats.lowest, currency)} (${madridDate(stats.lowestAt, {})}). Máximo: ${formatMoney(stats.highest, currency)}.`}
              </Text>
              <Text style={[s.note, muted]}>Registramos los precios de este juego desde el {shortDate(series[0].at)}.</Text>
              {periods.map((x) => (
                <Text key={x.label} style={[s.note, text]}>{x.label}: mínimo de {formatMoney(x.low.price, currency)}.</Text>
              ))}
              {sales && (
                <Text style={[s.note, text]}>
                  Ha bajado {sales.drops} {sales.drops === 1 ? 'vez' : 'veces'}; en oferta suele quedar en {formatMoney(sales.typical, currency)}.
                </Text>
              )}
              {perStore.length > 1 && perStore.map((h) => (
                <Text key={h.store} style={[s.note, muted]}>
                  {STORE_NAMES[h.store]}: ahora {formatMoney(h.current, currency)}, mínimo {formatMoney(h.lowest, currency)}{h.drops > 0 ? `, ha bajado ${h.drops} ${h.drops === 1 ? 'vez' : 'veces'}` : ''}.
                </Text>
              ))}
            </>
          ) : (
            <>
              <Text style={[s.note, muted]}>Aún no hay historial suficiente de este juego. Guardamos un punto cada vez que cambia el precio, solo de los juegos que seguimos.</Text>
              <TrackButton gameKey={game.key} title={game.title} />
            </>
          )}
          </Section>

          <Section title="Preguntas frecuentes">
            {faq.map((f) => (
              <View key={f.q} style={{ marginTop: 8 }}>
                <Text style={[s.note, text, { fontWeight: '700', marginTop: 0 }]}>{f.q}</Text>
                <Text style={[s.note, muted, { marginTop: 2 }]}>{f.a}</Text>
              </View>
            ))}
          </Section>
        </>
      )}
    </Animated.ScrollView>
    </View>
  );
}

/** Sección de la ficha: título + contenido. En iPhone va en una tarjeta redondeada (estilo «agrupado» de iOS). */
function Section({ title, children }: { title: string; children: ReactNode }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  if (!APPLE) {
    return (
      <>
        <Text accessibilityRole="header" aria-level={2} style={[s.h2, { color: colors.text, fontFamily: fonts.body }]}>{title}</Text>
        {children}
      </>
    );
  }
  return (
    <View style={s.group}>
      <Text accessibilityRole="header" aria-level={3} style={[s.groupTitle, { color: colors.textMuted, fontFamily: fonts.body }]}>{title}</Text>
      <View style={[s.groupCard, { backgroundColor: colors.surface, borderRadius: radius.cover }, depth.card]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  storeDot: { marginRight: 10 },
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 48 },
  actions: { flexDirection: 'row', alignItems: 'stretch', gap: 12, marginTop: 14 },
  retry: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 12 },
  backApple: { width: 40, height: 40, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontSize: fontSize.xl, fontWeight: '800', marginTop: 16 },
  group: { marginTop: 24 },
  groupTitle: { fontSize: fontSize.sm, fontWeight: '600', marginBottom: 8, marginLeft: 16 },
  groupCard: { padding: 8 },
  h2: { fontSize: fontSize.lg, fontWeight: '800', marginTop: 28, marginBottom: 8 },
  row: { minHeight: 56, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, gap: 8 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  rowName: { flexShrink: 1, gap: 2 },
  rowEnd: { alignItems: 'flex-end', gap: 2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  chartBox: { paddingVertical: 4 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  lowBanner: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 10 },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});
