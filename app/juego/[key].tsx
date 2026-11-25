import { useEffect, useMemo, useState } from 'react';
import { View, Text, Image, Pressable, ScrollView, StyleSheet, Linking, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { compareGame } from '../../src/services/compare';
import type { GameResult } from '../../src/services/grouping';
import { fetchPriceHistory } from '../../src/services/priceHistory';
import { bestOverTime, historyCurrency, historyStats, historyVerdict, type HistoryPoint } from '../../src/features/priceHistory';
import { gameTitleTag } from '../../src/features/seo';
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
  return (
    <View
      style={[s.chart, { borderColor: colors.border }]}
      accessible
      accessibilityLabel={`Historial del mejor precio: de ${spokenMoney(series[0].price, currency)} a ${spokenMoney(series[series.length - 1].price, currency)}, mínimo ${spokenMoney(min, currency)}`}
    >
      {series.map((p, i) => (
        <View
          key={`${p.at}-${i}`}
          style={{
            flex: 1,
            marginHorizontal: 1,
            height: Math.max(6, Math.round((p.price / max) * BAR_H)),
            backgroundColor: p.price === min ? colors.signal : colors.border,
          }}
        />
      ))}
    </View>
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

      {state === 'loading' && <Text style={[s.note, muted]}>Cargando…</Text>}
      {state === 'missing' && <Text style={[s.note, muted]}>No hemos podido cargar este juego. Vuelve a buscarlo.</Text>}

      {game && state === 'ready' && (
        <>
          {game.imageUrl && (
            <Image source={{ uri: game.imageUrl }} style={[s.cover, { borderRadius: radius.cover }]} resizeMode="cover" accessibilityIgnoresInvertColors />
          )}
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>{game.title}</Text>

          <PriceAlertBox game={game} current={alerts.get(game.key)} onSet={alerts.set} onClear={() => alerts.clear(game.key)} />

          <Text accessibilityRole="header" style={[s.h2, text]}>Dónde comprarlo</Text>
          {game.offers.map((o) => (
            <Pressable
              key={`${o.store}-${o.storeGameId}`}
              onPress={() => Linking.openURL(o.url)}
              accessibilityRole="link"
              accessibilityLabel={`${STORE_NAMES[o.store]}, ${o.price == null ? 'precio no disponible' : spokenMoney(o.price, o.currency)}. Abre la tienda`}
              style={[s.row, { borderColor: colors.border, borderRadius: radius.row }]}
            >
              <Text style={[s.rowName, text]}>{STORE_NAMES[o.store]}{o === game.best ? '  · mejor precio' : ''}</Text>
              <Text style={[s.rowPrice, { color: o === game.best ? colors.signal : colors.text, fontFamily: fonts.body }]}>
                {o.price == null ? 'No disponible' : formatMoney(o.price, o.currency)}
              </Text>
            </Pressable>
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
            <Text style={[s.note, muted]}>Aún no hay historial suficiente de este juego. Solo seguimos los títulos de nuestra lista y guardamos un punto cuando cambia el precio.</Text>
          )}
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', padding: GRID_PADDING, paddingBottom: 48 },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  cover: { width: '100%', aspectRatio: 460 / 215, marginTop: 8 },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginTop: 16 },
  h2: { fontSize: fontSize.lg, fontWeight: '700', marginTop: 24, marginBottom: 8 },
  row: { minHeight: 48, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 6 },
  rowName: { fontSize: fontSize.md },
  rowPrice: { fontSize: fontSize.md, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chart: { height: BAR_H + 2, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'flex-end' },
  note: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 8 },
});
