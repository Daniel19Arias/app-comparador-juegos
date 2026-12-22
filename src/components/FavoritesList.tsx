import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { StoreRow } from './StoreRow';
import { CoverArt } from './CoverArt';
import type { SFSymbol } from 'expo-symbols';
import { compareGame } from '../services/compare';
import { findGameForKey } from '../services/grouping';
import { discountPercent } from '../features/filters';
import { STORE_NAMES } from '../theme/stores';
import { Icon } from './Icon';
import { ruleText, type PriceAlert } from '../features/alerts';
import type { Favorite } from '../features/favorites';
import { formatMoney } from '../features/money';
import { tapLight, tapSelection } from '../lib/haptics';
import { fonts, fontSize, useTheme } from '../theme/tokens';
import { useSyncTick } from '../services/sync';
import { sortFavorites, parseFavSort, FAV_SORTS, FAV_SORT_KEY, type FavSort } from '../features/favSort';
import { ageText, changeText, dropsSummary, loadLastPrices, saveLastPrices, withLastPrice, type LastPrices } from '../features/lastPrices';
import { getAppStorage } from '../features/storage';

type Tab = 'all' | 'alert' | 'sale';
type Mode = 'list' | 'grid';

interface Live { price: number; currency: string; store: keyof typeof STORE_NAMES; saving: number | null }

/** Mejor precio actual de los primeros favoritos (de uno en uno, con la caché de `compareGame`). Los fallos se ignoran. */
function useLivePrices(items: Favorite[], country: string, isOwned: (k: string) => boolean): { live: Record<string, Live>; saved: LastPrices } {
  const [live, setLive] = useState<Record<string, Live>>({});
  const [saved, setSaved] = useState<LastPrices>({});
  const savedRef = useRef<LastPrices>({});
  useEffect(() => {
    void loadLastPrices(getAppStorage()).then((s) => { savedRef.current = { ...s, ...savedRef.current }; setSaved(savedRef.current); });
  }, []);
  const sig = items.slice(0, 8).map((f) => f.key).join('|') + country;
  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      for (const f of items.slice(0, 8)) {
        if (ctrl.signal.aborted) return;
        if (isOwned(f.key)) continue;
        try {
          const res = await compareGame(f.title, country, ctrl.signal);
          const g = findGameForKey(res.games, f.key);
          if (g?.best && g.best.price != null && !ctrl.signal.aborted) {
            const best = g.best;
            const saving = discountPercent(g);
            setLive((prev) => ({ ...prev, [f.key]: { price: best.price as number, currency: best.currency, store: best.store, saving } }));
            savedRef.current = withLastPrice(savedRef.current, f.key, { price: best.price as number, currency: best.currency, store: best.store, saving, at: Date.now() });
            void saveLastPrices(getAppStorage(), savedRef.current);
          }
        } catch { /* sin precio para este favorito */ }
      }
    })();
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return { live, saved };
}

/**
 * Lista de favoritos en iPhone: título grande con contador, selector «Todos / Con aviso» y filas en una tarjeta agrupada
 * (portada, título, aviso de precio si lo hay y flecha). Tocar abre la ficha; el marcador quita el favorito.
 */
export function FavoritesList({ items, country = 'ES', getAlert, isOwned, onRemove }: {
  country?: string;
  items: Favorite[];
  getAlert: (key: string) => PriceAlert | undefined;
  isOwned: (key: string) => boolean;
  onRemove: (key: string) => void;
}) {
  const { colors } = useTheme();
  const { live, saved } = useLivePrices(items, country, isOwned);
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('all');
  const withAlert = useMemo(() => items.filter((f) => getAlert(f.key)), [items, getAlert]);
  const [mode, setMode] = useState<Mode>('list');
  const onSale = useMemo(() => items.filter((f) => (live[f.key]?.saving ?? 0) > 0), [items, live]);
  const [sort, setSortState] = useState<FavSort>('added');
  const syncTick = useSyncTick();
  useEffect(() => {
    void Promise.resolve(getAppStorage().getItem(FAV_SORT_KEY)).then((v) => setSortState(parseFavSort(v))).catch(() => {});
  }, [syncTick]);
  const setSort = (id: FavSort) => { setSortState(id); void Promise.resolve(getAppStorage().setItem(FAV_SORT_KEY, id)).catch(() => {}); };
  const base = tab === 'alert' ? withAlert : tab === 'sale' ? onSale : items;
  const shown = useMemo(() => sortFavorites(base, sort, (k) => live[k] ?? saved[k]), [base, sort, live, saved]);
  const stat = (n: number, label: string, symbol: SFSymbol, glyph: string, color: string) => (
    <View key={label} accessible accessibilityLabel={`${label}: ${n}`} style={[s.stat, { backgroundColor: colors.surface }]}>
      <Icon symbol={symbol} glyph={glyph} size={18} color={color} />
      <Text style={[s.statNum, { color: colors.text, fontFamily: fonts.display }]}>{n}</Text>
      <Text style={[s.statLabel, { color: colors.textMuted, fontFamily: fonts.body }]}>{label}</Text>
    </View>
  );
  const seg = (id: Tab, label: string, n: number) => {
    const on = tab === id;
    return (
      <Pressable
        key={id}
        onPress={() => { tapSelection(); setTab(id); }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${label}, ${n}`}
        style={[s.seg, on && { backgroundColor: colors.accentFill }]}
      >
        <Text style={{ color: on ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{label} · {n}</Text>
      </Pressable>
    );
  };
  const drops = dropsSummary(items.filter((f) => !isOwned(f.key)).flatMap((f) => {
    const l = live[f.key] ?? saved[f.key];
    if (!l) return [];
    const prev = live[f.key] ? (saved[f.key]?.prev ?? (saved[f.key] && saved[f.key].price !== live[f.key].price ? saved[f.key].price : undefined)) : saved[f.key]?.prev;
    return [{ price: l.price, currency: l.currency, prev }];
  }));
  return (
    <View>
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Favoritos</Text>
      <Pressable
        onPress={() => { tapLight(); void Share.share({ message: `Mis favoritos en Gangazo:\n${items.map((f) => `• ${f.title}`).join('\n')}` }); }}
        accessibilityRole="button"
        accessibilityLabel="Compartir mi lista de favoritos"
        hitSlop={8}
        style={s.share}
      >
        <Icon symbol="square.and.arrow.up" glyph="↑" size={15} color={colors.focus} />
        <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Compartir lista</Text>
      </Pressable>
      {drops.count > 0 && (
        <View accessibilityRole="summary" style={[s.dropBanner, { backgroundColor: colors.surface }]}>
          <Icon symbol="arrow.down.circle.fill" glyph="↓" size={18} color="#34C759" />
          <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{drops.text} desde la última vez</Text>
        </View>
      )}
      <View style={s.stats}>
        {stat(items.length, 'Juegos', 'star.fill', '★', colors.focus)}
        {stat(withAlert.length, 'Con aviso', 'bell.fill', '🔔', '#FF9F0A')}
        {stat(onSale.length, 'En oferta', 'tag.fill', '%', '#34C759')}
      </View>
      <View style={s.toolbar}>
        <View style={[s.segWrap, { backgroundColor: colors.surface }]}>
          {seg('all', 'Todos', items.length)}
          {seg('alert', 'Aviso', withAlert.length)}
          {seg('sale', 'Oferta', onSale.length)}
        </View>
        <View style={[s.modeWrap, { backgroundColor: colors.surface }]}>
          {(['list', 'grid'] as Mode[]).map((m) => (
            <Pressable key={m} onPress={() => { tapSelection(); setMode(m); }} accessibilityRole="button" accessibilityState={{ selected: mode === m }} accessibilityLabel={m === 'list' ? 'Ver en lista' : 'Ver en cuadrícula'} style={[s.modeBtn, mode === m && { backgroundColor: colors.accentFill }]}>
              <Icon symbol={m === 'list' ? 'list.bullet' : 'square.grid.2x2.fill'} glyph={m === 'list' ? '☰' : '▦'} size={16} color={mode === m ? '#FFFFFF' : colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={s.sortRow} accessibilityRole="radiogroup">
        {FAV_SORTS.map(([id, label]) => (
          <Pressable key={id} hitSlop={6} onPress={() => { tapSelection(); setSort(id); }} accessibilityRole="radio" accessibilityState={{ checked: sort === id }} accessibilityLabel={`Ordenar: ${label}`} style={[s.sortChip, { backgroundColor: sort === id ? colors.accentFill : colors.surface }]}>
            <Text style={{ color: sort === id ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.xs, fontWeight: '700' }}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {shown.length === 0 ? (
        <View style={s.empty}>
          <Icon symbol="bell.slash" glyph="🔕" size={34} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md, textAlign: 'center', marginTop: 10 }}>
            {tab === 'sale' ? 'Ningún favorito está en oferta ahora mismo.' : 'Ningún favorito tiene aviso de precio. Ábrelo y toca «Avísame cuando».'}
          </Text>
        </View>
      ) : mode === 'grid' ? (
        <View style={s.grid}>
          {shown.map((f) => {
            const old = live[f.key] ? null : saved[f.key];
            const l: Live | undefined = live[f.key] ?? (old ? { price: old.price, currency: old.currency, store: old.store as Live['store'], saving: old.saving } : undefined);
            const owned = isOwned(f.key);
            return (
              <Pressable key={f.key} onPress={() => { tapLight(); router.push({ pathname: '/juego/[key]', params: { key: f.key } }); }} accessibilityRole="link" accessibilityLabel={`${f.title}${l ? `. ${formatMoney(l.price, l.currency)}` : ''}${owned ? '. Ya lo tienes' : ''}. Abrir ficha`} style={s.card}>
                <View style={[s.cover, { backgroundColor: colors.surfaceAlt }]}>
                  <CoverArt uri={f.imageUrl} title={f.title} size="sm" />
                  {l?.saving != null && l.saving > 0 && (
                    <View style={[s.save, { backgroundColor: colors.signal }]}><Text style={{ color: colors.onSignal, fontFamily: fonts.body, fontSize: 12, fontWeight: '800' }}>-{l.saving}%</Text></View>
                  )}
                  <Pressable onPress={() => { tapLight(); onRemove(f.key); }} accessibilityRole="button" accessibilityLabel={`Quitar ${f.title} de favoritos`} hitSlop={6} style={s.star}>
                    <Icon symbol="bookmark.fill" glyph="★" size={15} color="#FFFFFF" />
                  </Pressable>
                </View>
                <Text numberOfLines={1} style={[s.cardTitle, { color: colors.text, fontFamily: fonts.body }]}>{f.title}</Text>
                <Text numberOfLines={1} style={[s.cardSub, { color: owned ? '#34C759' : colors.focus, fontFamily: fonts.body }]}>
                  {owned ? 'Ya lo tienes' : l ? `${formatMoney(l.price, l.currency)} · ${STORE_NAMES[l.store]}` : 'Sin precio aún'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View>
          {shown.map((f, i) => {
            const a = getAlert(f.key);
            const old = live[f.key] ? null : saved[f.key];
            const l: Live | undefined = live[f.key] ?? (old ? { price: old.price, currency: old.currency, store: old.store as Live['store'], saving: old.saving } : undefined);
            const alertText = a ? `Aviso: ${ruleText(a, formatMoney)}` : null;
            const chg = isOwned(f.key) ? null : changeText(live[f.key] ? { ...live[f.key], prev: saved[f.key]?.prev ?? (saved[f.key] && saved[f.key].price !== live[f.key].price ? saved[f.key].price : undefined) } : old ?? { price: 0, currency: '' }, formatMoney);
            const sub = isOwned(f.key) ? 'Ya lo tienes' : [l ? STORE_NAMES[l.store] : null, chg, old ? `último precio ${ageText(old.at)}` : null, alertText].filter(Boolean).join(' · ') || 'Sin aviso de precio';
            return (
              <Swipeable
                key={f.key}
                overshootRight={false}
                renderRightActions={() => (
                  <Pressable onPress={() => { tapLight(); onRemove(f.key); }} accessibilityRole="button" accessibilityLabel={`Eliminar ${f.title} de favoritos`} style={s.swipeDelete}>
                    <Icon symbol="trash" glyph="🗑" size={20} color="#FFFFFF" />
                    <Text style={s.swipeText}>Quitar</Text>
                  </Pressable>
                )}
              >
              <StoreRow
                uri={f.imageUrl}
                title={f.title}
                subtitle={sub}
                action={l ? formatMoney(l.price, l.currency) : null}
                badge={l?.saving != null ? `-${l.saving}%` : null}
                onPress={() => router.push({ pathname: '/juego/[key]', params: { key: f.key } })}
                label={`${f.title}. ${sub}${l ? `. ${formatMoney(l.price, l.currency)}` : ''}. Abrir ficha`}
                last={i === shown.length - 1}
                trailing={
                  <Pressable onPress={() => { tapLight(); onRemove(f.key); }} accessibilityRole="button" accessibilityLabel={`Quitar ${f.title} de favoritos`} hitSlop={8} style={s.remove}>
                    <Icon symbol="bookmark.fill" glyph="★" size={18} color={colors.focus} />
                  </Pressable>
                }
              />
              </Swipeable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  dropBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, marginBottom: 12 },
  sortRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  sortChip: { minHeight: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center' },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.9, marginTop: 4 },
  share: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 6 },
  segWrap: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 999, padding: 4 },
  seg: { minHeight: 36, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  swipeDelete: { width: 88, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center', gap: 2 },
  swipeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: 8, marginTop: 14 },
  stat: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 24, lineHeight: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '600' },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 16, gap: 8 },
  modeWrap: { flexDirection: 'row', borderRadius: 999, padding: 4 },
  modeBtn: { width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '48%', gap: 4 },
  cover: { aspectRatio: 16 / 9, borderRadius: 14, overflow: 'hidden' },
  save: { position: 'absolute', left: 8, bottom: 8, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  star: { position: 'absolute', right: 8, top: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 6 },
  cardSub: { fontSize: 13, fontWeight: '600' },
  remove: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
});
