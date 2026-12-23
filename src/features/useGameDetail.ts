import { useEffect, useMemo, useRef, useState } from 'react';
import salesJson from '../../data/sales.json';
import { compareGame, type CompareResult, type StoreFailure } from '../services/compare';
import { recallSearch } from '../services/gameStore';
import { aliasFor } from './aliases';
import { baseVariantKey, findGameForKey, isAddOn, relevance, type GameResult } from '../services/grouping';
import { fetchPriceHistoryResult, type HistoryResult } from '../services/priceHistory';
import { gameFaq } from './faq';
import { bestOverTime, historyCurrency, historyStats, isHistoricLow, LOW_MIN_DAYS, lowestWithin, oneVersionPerStore, saleStats, storeHistory, trackedDays, withLivePrices, type HistoryPoint } from './priceHistory';
import { parseSales, saleEndsText } from './sales';
import { titleForKey } from './staticGames';
import { useCountry } from './useStoredState';
import { buyVerdict } from './verdict';

/** `similar`: no hay un juego con ese nombre exacto, pero sí parecidos. `error`: ninguna tienda ha dado nada y alguna ha fallado. */
export type DetailState = 'loading' | 'ready' | 'similar' | 'missing' | 'error';

/** Si a los 2 s falta alguna tienda, la ficha se abre con las que ya han contestado (una colgada tarda 8 s en darse por perdida). */
const SLOW_MS = 2000;
const MAX_SIMILAR = 6;
/** Con menos bajadas no se dice a cuánto «suele» quedar. */
const MIN_DROPS_TYPICAL = 3;
const NO_POINTS: HistoryPoint[] = [];

/** Datos de una ficha: ofertas vivas, tiendas que fallan, historial y lo que se deduce de él. Lo usan la app y la web. */
export function useGameDetail(key: string) {
  const [country] = useCountry();
  const [game, setGame] = useState<GameResult | null>(null);
  const [similar, setSimilar] = useState<GameResult[]>([]);
  const [failed, setFailed] = useState<StoreFailure[]>([]);
  const [state, setState] = useState<DetailState>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const [partial, setPartial] = useState(false);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [history, setHistory] = useState<HistoryResult | null>(null);
  const [attempt, setAttempt] = useState(0);
  const shown = useRef(''); // juego y país que ya están en pantalla

  useEffect(() => {
    if (!key) { setState('missing'); return; }
    const ctrl = new AbortController();
    const show = (g: GameResult, lost: StoreFailure[], incomplete = false) => {
      setPartial(incomplete);
      setGame(g);
      setFailed(lost);
      setCheckedAt(Date.now());
      setState('ready');
      shown.current = `${key}|${country}`;
    };
    // Venimos de una búsqueda: la ficha se abre al instante con las mismas ofertas de la tarjeta.
    const remembered = attempt === 0 ? recallSearch(key) : null;
    const known = remembered && (!remembered.country || remembered.country === country) ? remembered : null;
    if (known) {
      show(known.game, known.failed);
      if (known.complete) return;
    } else if (attempt === 0) {
      setGame(null);
      setState('loading');
    }
    setRefreshing(true);
    // Solo el juego exacto y solo si no hay nada en pantalla: con media lista de tiendas, un parecido podría ser otro juego.
    let slow = false;
    let early: CompareResult | null = null;
    const empty = !known && shown.current !== `${key}|${country}`;
    const showEarly = () => {
      const g = slow && empty && !ctrl.signal.aborted ? early?.games.find((x) => x.key === key && x.best?.price != null) : null;
      if (g) show(g, [], true);
    };
    const timer = setTimeout(() => { slow = true; showEarly(); }, SLOW_MS);
    compareGame(key, country, ctrl.signal, undefined, undefined, (r) => { early = r; showEarly(); })
      .then((r) => {
        const alias = aliasFor(key);
        const g = findGameForKey(r.games, key) ?? (alias ? findGameForKey(r.games, alias) : null);
        if (g) { show(g, r.failed); return; }
        if (known) return;
        // Reintentar sin suerte no borra lo que ya se veía.
        if (shown.current === `${key}|${country}`) { setFailed(r.failed); return; }
        const q = baseVariantKey(key);
        const near = r.games.filter((x) => !isAddOn(x.title) && relevance(x.key, q) < 3).slice(0, MAX_SIMILAR);
        setSimilar(near);
        setFailed(r.failed);
        setState(near.length > 0 ? 'similar' : r.failed.length > 0 ? 'error' : 'missing');
      })
      .catch(() => { if (!ctrl.signal.aborted && !known && shown.current !== `${key}|${country}`) setState('error'); })
      .finally(() => { clearTimeout(timer); if (!ctrl.signal.aborted) { setRefreshing(false); setPartial(false); } });
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [key, country, attempt]);

  // Historial: depende de los títulos, no de los precios (repetir la consulta de tiendas no lo vuelve a pedir).
  const titles = useMemo(() => (game ? [...new Set([game.title, ...game.offers.map((o) => o.gameTitle)])].join('\n') : ''), [game]);
  useEffect(() => {
    setHistory(null);
    if (!titles) return;
    const ctrl = new AbortController();
    void fetchPriceHistoryResult(titles.split('\n'), country, ctrl.signal).then((h) => { if (!ctrl.signal.aborted) setHistory(h); });
    return () => ctrl.abort();
  }, [titles, country]);

  const points = history?.points ?? NO_POINTS;
  // Último cambio GUARDADO y, encima, los precios que vemos ahora en las tiendas.
  const merged = useMemo(() => {
    if (!game) return points;
    const titles = Object.fromEntries(game.offers.map((o) => [o.store, o.gameTitle]));
    return withLivePrices(oneVersionPerStore(points, titles), game.offers, Date.now());
  }, [points, game]);
  const derived = useMemo(() => {
    const now = Date.now();
    const currency = historyCurrency(merged);
    const series = currency ? bestOverTime(merged, currency) : [];
    const stats = historyStats(series);
    const days = trackedDays(series, now);
    const sales = saleStats(series);
    const best = game?.best ?? null;
    const saleEnds = best?.store === 'steam' && best.regularPrice != null && best.price != null && best.regularPrice > best.price ? saleEndsText(parseSales(salesJson, now)) : null;
    return {
      currency, series, stats, days,
      since: series.length > 0 ? series[0].at : null,
      drops: sales?.drops ?? null,
      typical: sales && sales.drops >= MIN_DROPS_TYPICAL ? sales.typical : null,
      periods: [
        { label: 'Último año', low: lowestWithin(series, 365, now) },
        { label: 'Últimos 3 meses', low: lowestWithin(series, 90, now) },
      ].filter((x): x is { label: string; low: { price: number; at: number } } => x.low != null),
      perStore: currency ? storeHistory(merged, currency) : [],
      historicLow: !!best && (days ?? 0) >= LOW_MIN_DAYS && isHistoricLow(stats, best.price, best.currency, currency),
      verdict: best ? buyVerdict({ price: best.price, currency: best.currency, regularPrice: best.regularPrice ?? null, stats, historyCurrency: currency, drops: sales?.drops ?? null, days, note: saleEnds }) : null,
      faq: game ? gameFaq(game.title, game.offers, best, stats, currency, series.length > 0 ? series[0].at : null) : [],
    };
  }, [game, merged]);

  return {
    ...derived,
    /** Faltan tiendas por contestar: el mejor precio puede cambiar. */
    partial,
    state, game, similar, failed, refreshing, checkedAt, country,
    /** Nombre legible aunque el juego no se haya encontrado. */
    name: game?.title ?? titleForKey(key) ?? key,
    history: history == null ? ('loading' as const) : history.failed ? ('error' as const) : ('ready' as const),
    lastRecorded: points.length > 0 ? points[points.length - 1].at : null,
    checkedNow: merged.some((p) => p.title == null),
    retry: () => setAttempt((n) => n + 1),
  };
}

export type GameDetail = ReturnType<typeof useGameDetail>;
