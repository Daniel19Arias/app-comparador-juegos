import { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking, Platform, type PressableStateCallbackType } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Offer } from '../../src/stores/types';
import { compareGame } from '../../src/services/compare';
import type { GameResult } from '../../src/services/grouping';
import { fetchPriceHistory } from '../../src/services/priceHistory';
import { bestOverTime, historyCurrency, historyStats, historyVerdict, isHistoricLow, type HistoryPoint } from '../../src/features/priceHistory';
import { gameTitleTag } from '../../src/features/seo';
import { TrackButton } from '../../src/components/TrackButton';
import { DetailSkeleton } from '../../src/components/DetailSkeleton';
import { GameHero } from '../../src/components/GameHero';
import { PriceAlertBox } from '../../src/components/PriceAlertBox';
import { useAlerts, useCountry } from '../../src/features/useStoredState';
import { formatMoney, spokenMoney } from '../../src/features/money';
import { STORE_NAMES } from '../../src/theme/stores';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../../src/theme/tokens';
import { GRID_MAX_WIDTH, GRID_PADDING } from '../../src/components/useGrid';

const CHART_H = 132;

/** Gráfico en escalones: el precio se mantiene hasta el siguiente cambio. Eje desde cerca del mínimo para que se vea la bajada. */
function PriceChart({ series, currency, atLow }: { series: { at: number; price: number }[]; currency: string; atLow: boolean }) {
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
  const date = (at: number) => new Date(at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' });
  const label = { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontVariant: ['tabular-nums' as const] };
  const guide = (price: number, color: string) => ({ position: 'absolute' as const, left: 0, right: 0, bottom: y(price) * CHART_H, borderTopWidth: 1, borderStyle: 'dashed' as const, borderColor: color });
  return (
    <View
      accessible
      accessibilityLabel={`Historial del mejor precio, del ${date(series[0].at)} al ${date(last.at)}: de ${spokenMoney(series[0].price, currency)} a ${spokenMoney(last.price, currency)}, máximo ${spokenMoney(max, currency)}, mínimo ${spokenMoney(min, currency)}`}
      style={[s.chartBox, { backgroundColor: colors.surface, borderColor: atLow ? colors.signal : colors.border, borderWidth: atLow ? 2 : 1 }]}
    >
      <View style={s.chartHead}>
        <View>
          <Text style={label}>Ahora</Text>
          <Text style={{ color: colors.text, fontFamily: fonts.display, fontSize: fontSize.price, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{formatMoney(last.price, currency)}</Text>
          {drop > 0 && (
            <View style={[s.dropChip, { backgroundColor: colors.signal, borderColor: colors.onSignal }]}>
              <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: fontSize.xs, fontWeight: '700' }}>↓ {drop}% bajo el máximo</Text>
            </View>
          )}
        </View>
        <View style={s.chartRange}>
          <Text style={label}>Máx. {formatMoney(max, currency)}</Text>
          <Text style={[label, { color: colors.text, fontWeight: '700' }]}>Mín. {formatMoney(min, currency)}</Text>
        </View>
      </View>
      <View style={[s.chart, { height: CHART_H, backgroundColor: colors.bg, borderColor: colors.border }]}>
        {[0.25, 0.5, 0.75].map((f) => (
          <View key={f} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: f * CHART_H, height: 1, backgroundColor: colors.border }} />
        ))}
        <View pointerEvents="none" style={guide(max, colors.textMuted)} />
        <View pointerEvents="none" style={guide(min, colors.signal)} />
        {series.map((p, i) => {
          const isMin = p.price === min;
          return (
            <View key={`${p.at}-${i}`} style={{ flex: weights[i], height: '100%', justifyContent: 'flex-end' }}>
              <View
                style={{
                  height: y(p.price) * CHART_H,
                  backgroundColor: isMin ? colors.signal : colors.surfaceAlt,
                  borderWidth: 1,
                  borderBottomWidth: 0,
                  borderColor: isMin ? colors.onSignal : colors.textMuted,
                }}
              />
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: y(p.price) * CHART_H - 2, height: 4, backgroundColor: isMin ? colors.onSignal : colors.text }} />
              <Text numberOfLines={1} style={{ position: 'absolute', left: 6, bottom: 8, color: isMin ? colors.onSignal : colors.text, fontFamily: fonts.display, fontSize: fontSize.sm, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {formatMoney(p.price, currency)}
              </Text>
            </View>
          );
        })}
      </View>
      <View style={s.axis}>
        <Text style={label}>{date(series[0].at)}</Text>
        <Text style={label}>{date(last.at)}</Text>
      </View>
    </View>
  );
}

/** Aviso destacado: el juego está en su precio más bajo registrado. */
function LowBanner({ since }: { since: number }) {
  const { colors, radius } = useTheme();
  return (
    <View accessible accessibilityRole="summary" style={[s.lowBanner, { backgroundColor: colors.signal, borderColor: colors.onSignal, borderRadius: radius.row }]}>
      <View style={[s.lowArrow, { backgroundColor: colors.onSignal }]}>
        <Text style={{ color: colors.signal, fontFamily: fonts.display, fontSize: fontSize.xl, fontWeight: '700' }}>↓</Text>
      </View>
      <View style={s.lowBody}>
        <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700' }}>MÍNIMO HISTÓRICO</Text>
        <Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: fontSize.sm, marginTop: 2 }}>
          Nunca ha estado más barato desde que seguimos su precio ({new Date(since).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' })}).
        </Text>
      </View>
    </View>
  );
}

function OfferRow({ offer, best }: { offer: Offer; best: boolean }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const store = STORE_NAMES[offer.store];
  const priced = offer.price != null;
  const fg = best ? colors.onSignal : colors.text;
  return (
    <Pressable
      onPress={() => Linking.openURL(offer.url)}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="link"
      accessibilityLabel={`${store}${best ? ', mejor precio' : ''}, ${priced ? spokenMoney(offer.price as number, offer.currency) : 'precio no disponible'}. Abre la tienda`}
      style={(st: PressableStateCallbackType & { hovered?: boolean }) => [
        s.row,
        {
          borderColor: st.hovered || st.pressed || focused ? colors.focus : colors.border,
          borderRadius: radius.row,
          backgroundColor: best ? colors.signal : 'transparent',
        },
        focusRing(colors.focus, focused),
      ]}
    >
      <View style={s.rowName}>
        <Text style={{ color: fg, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '600' }}>{store}</Text>
        {best && <Text style={{ color: fg, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '700' }}>MEJOR PRECIO</Text>}
      </View>
      <View style={s.rowEnd}>
        <Text style={{ color: fg, fontFamily: fonts.display, fontSize: fontSize.lg, fontWeight: '700', fontVariant: ['tabular-nums'], textAlign: 'right' }}>
          {priced ? formatMoney(offer.price as number, offer.currency) : 'No disponible'}
        </Text>
        <Text style={{ color: best ? colors.onSignal : colors.focus, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '600' }}>Abrir ›</Text>
      </View>
    </Pressable>
  );
}

export default function GameDetail() {
  const { key: rawKey } = useLocalSearchParams<{ key: string }>();
  const key = decodeURIComponent(String(rawKey ?? ''));
  const { colors, radius } = useTheme();
  const router = useRouter();
  const [country] = useCountry();
  const alerts = useAlerts(country);
  const [game, setGame] = useState<GameResult | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [backFocused, setBackFocused] = useState(false);

  useEffect(() => {
    if (!key) { setState('missing'); return; }
    const ctrl = new AbortController();
    setState('loading');
    compareGame(key, country, ctrl.signal)
      .then((r) => {
        const g = r.games.find((x) => x.key === key) ?? null;
        setGame(g);
        setState(g ? 'ready' : 'missing');
        if (g) fetchPriceHistory(g.title, country, ctrl.signal).then((h) => { if (!ctrl.signal.aborted) setHistory(h); });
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

  const currency = useMemo(() => historyCurrency(history), [history]);
  const series = useMemo(() => (currency ? bestOverTime(history, currency) : []), [history, currency]);
  const stats = useMemo(() => historyStats(series), [series]);

  const historicLow = game?.best ? isHistoricLow(stats, game.best.price, game.best.currency, currency) : false;

  const text = { color: colors.text, fontFamily: fonts.body };
  const muted = { color: colors.textMuted, fontFamily: fonts.body };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.page}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        onFocus={(e) => setBackFocused(focusVisible(e))}
        onBlur={() => setBackFocused(false)}
        accessibilityRole="button"
        accessibilityLabel="Volver a la búsqueda"
        style={[s.back, focusRing(colors.focus, backFocused)]}
      >
        <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>‹ Volver</Text>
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
            <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Volver a buscar</Text>
          </Pressable>
        </View>
      )}

      {game && state === 'ready' && (
        <>
          <GameHero game={game} historicLow={historicLow} />
          {historicLow && stats && <LowBanner since={series[0].at} />}
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{game.title}</Text>

          <PriceAlertBox game={game} current={alerts.get(game.key)} onSet={alerts.set} onClear={() => alerts.clear(game.key)} />

          <Text accessibilityRole="header" style={[s.h2, text]}>Dónde comprarlo</Text>
          {game.offers.map((o) => (
            <OfferRow key={`${o.store}-${o.storeGameId}`} offer={o} best={o === game.best} />
          ))}

          <Text accessibilityRole="header" style={[s.h2, text]}>Historial de precios</Text>
          {stats && currency ? (
            <>
              <PriceChart series={series} currency={currency} atLow={historicLow} />
              <Text style={[s.note, text]}>
                {historyVerdict(stats) === 'at-low'
                  ? 'Ahora está en su precio más bajo registrado.'
                  : `Mínimo registrado: ${formatMoney(stats.lowest, currency)} (${new Date(stats.lowestAt).toLocaleDateString('es-ES')}). Máximo: ${formatMoney(stats.highest, currency)}.`}
              </Text>
            </>
          ) : (
            <>
              <Text style={[s.note, muted]}>Aún no hay historial suficiente de este juego. Guardamos un punto cada vez que cambia el precio, solo de los juegos que seguimos.</Text>
              <TrackButton gameKey={game.key} title={game.title} />
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 48 },
  retry: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 12 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginTop: 16 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 8 },
  row: { minHeight: 56, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 6, gap: 8 },
  rowName: { flexShrink: 1, gap: 2 },
  rowEnd: { alignItems: 'flex-end', gap: 2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8 },
  chartBox: { borderRadius: 8, padding: 14 },
  chartHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12, gap: 8 },
  dropChip: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 1, marginTop: 4 },
  chartRange: { alignItems: 'flex-end', gap: 2 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 2, borderWidth: 1, paddingHorizontal: 2 },
  lowBanner: { marginTop: 12, flexDirection: 'row', alignItems: 'stretch', borderWidth: 2, overflow: 'hidden' },
  lowArrow: { width: 52, alignItems: 'center', justifyContent: 'center' },
  lowBody: { flex: 1, paddingHorizontal: 14, paddingVertical: 10 },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});
