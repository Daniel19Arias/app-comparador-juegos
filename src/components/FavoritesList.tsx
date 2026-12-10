import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { StoreRow } from './StoreRow';
import { compareGame } from '../services/compare';
import { savingsPercent } from '../features/filters';
import { STORE_NAMES } from '../theme/stores';
import { Icon } from './Icon';
import { alertKind, ruleText, type PriceAlert } from '../features/alerts';
import type { Favorite } from '../features/favorites';
import { formatMoney } from '../features/money';
import { tapLight, tapSelection } from '../lib/haptics';
import { fonts, fontSize, useTheme } from '../theme/tokens';
import { ageText, loadLastPrices, saveLastPrices, withLastPrice, type LastPrices } from '../features/lastPrices';
import { getAppStorage } from '../features/storage';

type Tab = 'all' | 'alert';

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
          const g = res.games.find((x) => x.key === f.key) ?? res.games[0];
          if (g?.best && g.best.price != null && !ctrl.signal.aborted) {
            const best = g.best;
            const saving = savingsPercent(g);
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
  const shown = tab === 'alert' ? withAlert : items;
  const seg = (id: Tab, label: string, n: number) => {
    const on = tab === id;
    return (
      <Pressable
        key={id}
        onPress={() => { tapSelection(); setTab(id); }}
        accessibilityRole="button"
        accessibilityState={{ selected: on }}
        accessibilityLabel={`${label}, ${n}`}
        style={[s.seg, on && { backgroundColor: colors.focus }]}
      >
        <Text style={{ color: on ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{label} · {n}</Text>
      </Pressable>
    );
  };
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
      <View style={[s.segWrap, { backgroundColor: colors.surface }]}>
        {seg('all', 'Todos', items.length)}
        {seg('alert', 'Con aviso', withAlert.length)}
      </View>
      {shown.length === 0 ? (
        <View style={s.empty}>
          <Icon symbol="bell.slash" glyph="🔕" size={34} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md, textAlign: 'center', marginTop: 10 }}>
            Ningún favorito tiene aviso de precio. Ábrelo y toca «Avísame cuando».
          </Text>
        </View>
      ) : (
        <View>
          {shown.map((f, i) => {
            const a = getAlert(f.key);
            const old = live[f.key] ? null : saved[f.key];
            const l: Live | undefined = live[f.key] ?? (old ? { price: old.price, currency: old.currency, store: old.store as Live['store'], saving: old.saving } : undefined);
            const alertText = a ? `Aviso: ${ruleText(a, formatMoney)}` : null;
            const sub = isOwned(f.key) ? 'Ya lo tienes' : [l ? STORE_NAMES[l.store] : null, old ? `último precio ${ageText(old.at)}` : null, alertText].filter(Boolean).join(' · ') || 'Sin aviso de precio';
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
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.9, marginTop: 4 },
  share: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginTop: 6 },
  segWrap: { flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 999, padding: 4, marginTop: 14, marginBottom: 16 },
  seg: { minHeight: 36, paddingHorizontal: 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  swipeDelete: { width: 88, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center', gap: 2 },
  swipeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  remove: { width: 32, height: 44, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
});
