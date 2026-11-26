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

const BAR_H = 96;

function PriceChart({ series, currency }: { series: { at: number; price: number }[]; currency: string }) {
  const { colors } = useTheme();
  const max = Math.max(...series.map((p) => p.price));
  const min = Math.min(...series.map((p) => p.price));
  const date = (at: number) => new Date(at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' });
  const muted = { color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontVariant: ['tabular-nums' as const] };
  return (
    <View
      accessible
      accessibilityLabel={`Historial del mejor precio, del ${date(series[0].at)} al ${date(series[series.length - 1].at)}: de ${spokenMoney(series[0].price, currency)} a ${spokenMoney(series[series.length - 1].price, currency)}, máximo ${spokenMoney(max, currency)}, mínimo ${spokenMoney(min, currency)}`}
    >
      <View style={s.axis}>
        <Text style={muted}>Máx. {formatMoney(max, currency)}</Text>
        <Text style={[muted, { color: colors.text, fontWeight: '600' }]}>Mín. {formatMoney(min, currency)}</Text>
      </View>
      <View style={[s.chart, { borderColor: colors.textMuted }]}>
        {series.map((p, i) => (
          <View
            key={`${p.at}-${i}`}
            style={{
              flex: 1,
              marginHorizontal: 1,
              height: Math.max(6, Math.round((p.price / max) * BAR_H)),
              backgroundColor: p.price === min ? colors.signal : colors.textMuted,
              opacity: p.price === min ? 1 : 0.45,
              borderWidth: p.price === min ? 1 : 0,
              borderColor: colors.text,
            }}
          />
        ))}
      </View>
      <View style={s.axis}>
        <Text style={muted}>{date(series[0].at)}</Text>
        <Text style={muted}>{date(series[series.length - 1].at)}</Text>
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
        <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>‹ Volver</Text>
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
            <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Volver a buscar</Text>
          </Pressable>
        </View>
      )}

      {game && state === 'ready' && (
        <>
          <GameHero game={game} historicLow={historicLow} />
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{game.title}</Text>

          <PriceAlertBox game={game} current={alerts.get(game.key)} onSet={alerts.set} onClear={() => alerts.clear(game.key)} />

          <Text accessibilityRole="header" style={[s.h2, text]}>Dónde comprarlo</Text>
          {game.offers.map((o) => (
            <OfferRow key={`${o.store}-${o.storeGameId}`} offer={o} best={o === game.best} />
          ))}

          <Text accessibilityRole="header" style={[s.h2, text]}>Historial de precios</Text>
          {stats && currency ? (
            <>
              <PriceChart series={series} currency={currency} />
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
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  chart: { height: BAR_H + 2, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'flex-end' },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});
