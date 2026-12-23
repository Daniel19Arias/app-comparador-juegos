import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, View, Text, Pressable, StyleSheet, Linking, Platform, type PressableStateCallbackType } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { trackedKeys } from '../../src/features/staticGames';
import type { Offer } from '../../src/stores/types';
import type { StoreFailure } from '../../src/services/compare';
import { offerPlatforms } from '../../src/services/grouping';
import { useGameDetail } from '../../src/features/useGameDetail';
import { missingStoresText } from '../../src/features/failures';
import { historyVerdict } from '../../src/features/priceHistory';
import { gameTitleTag } from '../../src/features/seo';
import { TrackButton } from '../../src/components/TrackButton';
import { GameRow } from '../../src/components/GameRow';
import { PriceChart } from '../../src/components/PriceChart';
import { DetailSkeleton } from '../../src/components/DetailSkeleton';
import { FavoriteButton } from '../../src/components/FavoriteButton';
import { GameHero } from '../../src/components/GameHero';
import { AppHeader } from '../../src/components/AppHeader';
import { PriceStats } from '../../src/components/PriceStats';
import { ShareButton } from '../../src/components/ShareButton';
import { PriceAlertBox } from '../../src/components/PriceAlertBox';
import { OtherCountries } from '../../src/components/OtherCountries';
import { TrailerSection } from '../../src/components/TrailerSection';
import { OwnedButton } from '../../src/components/OwnedButton';
import { useAlerts, useFavorites, useOwned } from '../../src/features/useStoredState';
import { formatMoney, spokenMoney } from '../../src/features/money';
import { STORE_NAMES, STORE_KIND, STORE_KIND_LABEL } from '../../src/theme/stores';
import { useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE, ANDROID, APPLE, useDepth, WEB_APP } from '../../src/theme/tokens';
import { GamePage } from '../../src/web';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../../src/components/useGrid';
import { TAB_BAR_SPACE } from '../../src/components/GlassTabBar';
import { Gold, goldGlow } from '../../src/components/Gold';
import { Icon } from '../../src/components/Icon';
import { VerdictCard } from '../../src/components/VerdictCard';
import { StickyBuy } from '../../src/components/StickyBuy';
import { StoreLogo } from '../../src/components/StoreLogo';
import { DealVersions, useOtherVersions } from '../../src/components/DealVersions';
import { InstantGamingLink } from '../../src/components/InstantGamingLink';
import { ShareChannels } from '../../src/components/ShareChannels';
import { bestOffers } from '../../src/features/ties';
import { gameShareParts } from '../../src/features/shareLinks';
import { madridDate } from '../../src/lib/tz';
import { shortDate } from '../../src/features/freshness';

/** Aviso: el juego está en su precio más bajo registrado. */
function LowBanner({ since }: { since: number }) {
  const { colors, radius } = useTheme();
  return (
    <View accessible style={[s.lowBanner, { backgroundColor: colors.signal, borderRadius: radius.row }, goldGlow]}>
      <Gold radius={radius.row} />
      <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '800' }}>Mínimo registrado</Text>
      <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: fontSize.sm, marginTop: 2 }}>
        Es su precio más bajo desde que lo seguimos ({madridDate(since, { day: 'numeric', month: 'short', year: 'numeric' })}).
      </Text>
    </View>
  );
}

function OfferRow({ offer, best, variant = false }: { offer: Offer; best: boolean; /** Otra versión de una tienda que ya tiene su fila. */ variant?: boolean }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const store = STORE_NAMES[offer.store];
  const priced = offer.price != null;
  const pct = priced && offer.regularPrice != null && offer.regularPrice > (offer.price as number) ? Math.round((1 - (offer.price as number) / offer.regularPrice) * 100) : null;
  const fg = best ? colors.onSignal : colors.text;
  const platforms = offerPlatforms(offer.gameTitle);
  const kind = [STORE_KIND_LABEL[STORE_KIND[offer.store]], platforms ? `para ${platforms}` : variant ? 'otra versión' : null].filter(Boolean).join(' · ');
  return (
    <Pressable
      onPress={() => Linking.openURL(offer.url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${store}, ${kind.toLowerCase()}${best ? ', mejor precio' : ''}, ${priced ? spokenMoney(offer.price as number, offer.currency) : 'precio no disponible'}${pct != null && pct >= 1 ? `, ${pct} % menos` : ''}. Abre la tienda`}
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
        <Text style={{ color: best ? colors.onSignal : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs }}>{kind}</Text>
      </View>
      </View>
      <View style={s.rowEnd}>
        <Text style={{ color: fg, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '800', fontVariant: ['tabular-nums'], textAlign: 'right' }}>
          {priced ? formatMoney(offer.price as number, offer.currency) : 'Sin precio ahora'}
        </Text>
        {pct != null && pct >= 1 && (
          <Text style={{ color: best ? colors.onSignal : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, textAlign: 'right' }}>
            <Text style={{ textDecorationLine: 'line-through' }}>{formatMoney(offer.regularPrice as number, offer.currency)}</Text>{`  -${pct}\u00A0%`}
          </Text>
        )}
        <Text style={{ color: best ? colors.onSignal : colors.focus, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Ver en {store} ›</Text>
      </View>
    </Pressable>
  );
}

/** Tiendas que no han respondido: la comparación está incompleta y hay que decirlo. */
function StoreFailures({ failed, busy, onRetry }: { failed: StoreFailure[]; busy: boolean; onRetry: () => void }) {
  const { colors } = useTheme();
  const missing = missingStoresText(failed);
  if (!missing) return null;
  return (
    <View accessibilityLiveRegion="polite" style={{ paddingHorizontal: 12, paddingVertical: 4 }}>
      <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>{missing}</Text>
      <TextButton label={busy ? 'Consultando…' : 'Reintentar'} onPress={onRetry} disabled={busy} />
    </View>
  );
}

function TextButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" style={[s.retry, { borderColor: colors.border, borderRadius: radius.row }]}>
      <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** Exportación estática: una página prerenderizada por cada juego seguido (el resto cae a la plantilla `[key]`). */
export function generateStaticParams() {
  return trackedKeys().map((key) => ({ key }));
}

function AppGameDetail() {
  const { key: rawKey } = useLocalSearchParams<{ key: string }>();
  const key = decodeURIComponent(String(rawKey ?? ''));
  const { colors } = useTheme();
  const router = useRouter();
  const d = useGameDetail(key);
  const { game, state, stats, series, currency, verdict, faq, historicLow, country, checkedNow, lastRecorded, perStore, periods } = d;
  const tied = bestOffers(game?.offers ?? [], game?.best ?? null);
  const alerts = useAlerts(country);
  const owned = useOwned();
  const favs = useFavorites();
  const [backFocused, setBackFocused] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  // Título de la pestaña (y de lo que indexan los buscadores que ejecutan JS) según el juego.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const prev = document.title;
    if (game) document.title = gameTitleTag(game.title, game.best?.price != null ? formatMoney(game.best.price, game.best.currency) : null);
    return () => { document.title = prev; };
  }, [game]);

  const otherVersions = useOtherVersions(game?.title, country, game?.offers ?? []);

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
      <View style={APPLE ? s.topBar : undefined}>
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
      {APPLE && game && state === 'ready' && (
        <View style={[s.favPill, { backgroundColor: favs.has(game.key) ? colors.accentFill : colors.surface }]}>
          <FavoriteButton
            active={favs.has(game.key)}
            onPress={() => favs.toggleGame(game)}
            notch={favs.has(game.key) ? colors.accentFill : colors.surface}
            color={favs.has(game.key) ? '#FFFFFF' : colors.focus}
            label={favs.has(game.key) ? 'En favoritos' : 'Favorito'}
          />
        </View>
      )}
      </View>

      {state === 'loading' && <DetailSkeleton />}
      {(state === 'missing' || state === 'error' || state === 'similar') && (
        <View>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>
            {state === 'similar' ? `¿Es alguno de estos?` : state === 'error' ? 'Las tiendas no han respondido' : `No encontramos «${d.name}»`}
          </Text>
          <Text style={[s.note, muted]}>
            {state === 'similar'
              ? `Ninguna tienda tiene «${d.name}» con ese nombre exacto. Esto es lo más parecido:`
              : state === 'error'
                ? 'No hemos podido consultar sus precios. Comprueba tu conexión e inténtalo de nuevo.'
                : 'No está en las tiendas que consultamos con ese nombre. Prueba en inglés o sin la edición.'}
          </Text>
          {state === 'similar' && d.similar.map((g) => (
            <GameRow key={g.key} game={g} favorite={favs.has(g.key)} onToggleFavorite={favs.toggleGame} owned={owned.isOwned(g.key)} />
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {state === 'error' && <TextButton label="Reintentar" onPress={d.retry} />}
            <TextButton label="Volver a buscar" onPress={() => router.replace({ pathname: '/', params: { q: d.name } })} />
          </View>
        </View>
      )}

      {game && state === 'ready' && (
        <>
          {APPLE ? (
            <AppHeader game={game} historicLow={historicLow} partial={d.partial} />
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
              <OfferRow key={`${o.store}-${o.storeGameId}`} offer={o} best={o === game.best || tied.includes(o)} />
            ))}
            {game.variants?.map((o) => (
              <OfferRow key={`v-${o.store}-${o.storeGameId}`} offer={o} best={false} variant />
            ))}
            <StoreFailures failed={d.failed} busy={d.refreshing} onRetry={d.retry} />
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
          {d.history === 'loading' ? (
            <Text style={[s.note, muted]}>Cargando el historial…</Text>
          ) : d.history === 'error' ? (
            <Text style={[s.note, muted]}>No hemos podido cargar el historial de este juego. Vuelve a abrir la ficha en un momento.</Text>
          ) : stats && currency ? (
            <>
              <PriceChart series={series} currency={currency} checkedNow={checkedNow} />
              {lastRecorded != null && (
                <Text style={[s.note, muted]}>
                  Último cambio: {shortDate(lastRecorded)}. {checkedNow ? 'La gráfica incluye el precio de hoy.' : 'No tenemos el precio de hoy para añadirlo.'}
                </Text>
              )}
              {historyVerdict(stats) !== 'at-low' && (
                <Text style={[s.note, text]}>
                  Mínimo registrado: {formatMoney(stats.lowest, currency)} ({madridDate(stats.lowestAt, {})}). Máximo: {formatMoney(stats.highest, currency)}.
                </Text>
              )}
              <Text style={[s.note, muted]}>Seguimos su precio desde el {shortDate(series[0].at)}.</Text>
              {periods.map((x) => (
                <Text key={x.label} style={[s.note, text]}>{x.label}: mínimo de {formatMoney(x.low.price, currency)}.</Text>
              ))}
              {d.drops != null && (
                <Text style={[s.note, text]}>
                  Ha bajado {d.drops} {d.drops === 1 ? 'vez' : 'veces'} desde que lo seguimos.{d.typical != null ? ` Cuando baja, suele quedar en ${formatMoney(d.typical, currency)}.` : ''}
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
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, zIndex: 1 },
  favPill: { borderRadius: 22 },
  backApple: { width: 40, height: 40, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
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
  lowBanner: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 10 },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});

/** En la web cada ficha es una pantalla nueva; `key` evita que una muestre datos de la anterior. */
export default function GameDetail() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return WEB_APP ? <GamePage key={key} gameKey={key ?? ''} /> : <AppGameDetail />;
}
