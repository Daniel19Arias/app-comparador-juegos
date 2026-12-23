import { pctText } from '../features/pct';
import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions, type PressableStateCallbackType } from 'react-native';
import type { GameResult } from '../services/compare';
import { CoverArt } from './CoverArt';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible, cutCorner } from '../theme/tokens';
import { STORE_NAMES } from '../theme/stores';
import { FavoriteButton } from './FavoriteButton';
import { formatMoney, spokenBestPrice } from '../features/money';
import { bestStoresText } from '../features/ties';
import { discountPercent } from '../features/filters';
import { GRID_MAX_WIDTH } from './useGrid';
import { StoreRow } from './StoreRow';
import { useRouter } from 'expo-router';
import { openCardMenu } from '../features/cardMenu';

type PressState = PressableStateCallbackType & { hovered?: boolean };

/** Ancho máximo de la lista: más ancho separa demasiado el título del precio. */
export const LIST_MAX_WIDTH = Math.min(GRID_MAX_WIDTH, 880);

/** Variante compacta de GameCard: miniatura, título, otras tiendas en una línea y mejor precio a la derecha. */
export function GameRow({ game, favorite, onToggleFavorite, historicLow = false, owned = false }: { game: GameResult; favorite: boolean; onToggleFavorite: (g: GameResult) => void; historicLow?: boolean; owned?: boolean }) {
  const router = useRouter();
  const { colors, radius } = useTheme();
  const { width } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const best = game.best;
  const saving = discountPercent(game);
  const thumbW = width >= 640 ? 112 : 64;
  const others = game.offers.filter((o) => o !== best && o.price != null);
  const othersLine = others.map((o) => `${STORE_NAMES[o.store]} ${formatMoney(o.price as number, o.currency)}`).join(', ');

  if (APPLE) {
    const nOthers = others.length;
    const sub = [best ? STORE_NAMES[best.store] : null, nOthers > 0 ? `y ${nOthers} tienda${nOthers > 1 ? 's' : ''} más` : null, owned ? 'Ya lo tienes' : null, historicLow ? 'Mínimo registrado' : null].filter(Boolean).join(' · ');
    const has = !!best && best.price != null;
    return (
      <StoreRow
        uri={game.imageUrl}
        title={game.title}
        subtitle={has ? sub : 'Sin precio ahora'}
        action={has ? formatMoney(best.price as number, best.currency) : null}
        badge={saving != null ? pctText(saving) : null}
        onPress={() => router.push({ pathname: '/juego/[key]', params: { key: game.key } })}
        onLongPress={() => openCardMenu({ game, favorite, onToggleFavorite: () => onToggleFavorite(game), onOpenDetail: () => router.push({ pathname: '/juego/[key]', params: { key: game.key } }) })}
        label={has ? `${game.title}. ${spokenBestPrice(best.price as number, best.currency, bestStoresText(game), saving)}.${historicLow ? ' En su mínimo registrado.' : ''} Abre la ficha` : game.title}
        trailing={<FavoriteButton active={favorite} onPress={() => onToggleFavorite(game)} />}
      />
    );
  }

  const body = (
    <>
      <View style={[s.thumb, { width: thumbW, height: Math.round((thumbW * 215) / 460), borderRadius: radius.row, backgroundColor: colors.surfaceAlt }]}>
        <CoverArt uri={game.imageUrl} title={game.title} size="sm" />
      </View>
      <View style={s.info}>
        <Text style={[s.title, { color: colors.text, fontFamily: fonts.body }]} numberOfLines={2}>{game.title}</Text>
        {historicLow && (
          <View style={[s.lowPill, { backgroundColor: colors.signal, borderColor: colors.onSignal }]}>
            <Text style={{ color: colors.onSignal, fontFamily: fonts.display, fontSize: fontSize.xs, fontWeight: '700', }}>↓ Mínimo registrado</Text>
          </View>
        )}
        {owned && <Text style={[s.others, { color: colors.textMuted, fontFamily: fonts.body, fontWeight: '600' }]}>Ya lo tienes</Text>}
        {othersLine !== '' && (
          <Text style={[s.others, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={2}>{othersLine}</Text>
        )}
      </View>
      {best && best.price != null ? (
        <View style={s.priceCol}>
          <View
            accessible
            accessibilityLabel={spokenBestPrice(best.price, best.currency, bestStoresText(game), saving)}
            style={[s.plate, cutCorner, { backgroundColor: colors.signal }]}
          >
            <Text style={[s.plateText, { color: colors.onSignal, fontFamily: fonts.display }]}>{formatMoney(best.price, best.currency)}</Text>
          </View>
          <Text style={[s.meta, { color: colors.textMuted, fontFamily: fonts.body }]} numberOfLines={1}>
            {STORE_NAMES[best.store]}
          </Text>
        </View>
      ) : (
        <Text style={[s.meta, { color: colors.textMuted, fontFamily: fonts.body }]}>Sin precio ahora</Text>
      )}
    </>
  );

  return (
    <View style={[s.row, { borderBottomColor: colors.border }, historicLow && { borderLeftWidth: 4, borderLeftColor: colors.signal, paddingLeft: 8 }]}>
      {best && best.price != null ? (
        <Pressable
          onPress={() => router.push({ pathname: '/juego/[key]', params: { key: game.key } })}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="link"
          accessibilityLabel={`${game.title}. ${spokenBestPrice(best.price, best.currency, bestStoresText(game), saving)}.${historicLow ? ' En su mínimo registrado.' : ''} Abre la ficha`}
          style={(st: PressState) => [
            s.link,
            { borderRadius: radius.row },
            (st.hovered || st.pressed) && { backgroundColor: colors.surfaceAlt },
            focusRing(colors.focus, focused),
          ]}
        >
          {body}
        </Pressable>
      ) : (
        <View style={s.link}>{body}</View>
      )}
      <FavoriteButton active={favorite} onPress={() => onToggleFavorite(game)} />
    </View>
  );
}

const s = StyleSheet.create({
  lowPill: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, marginTop: 4, borderWidth: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 64, paddingVertical: 8, borderBottomWidth: 1, width: '100%', maxWidth: LIST_MAX_WIDTH },
  link: { flex: 1, minWidth: 0, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4, paddingHorizontal: 4 },
  thumb: { overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, minWidth: 0, gap: 2 },
  title: { fontSize: fontSize.sm, fontWeight: '600', lineHeight: 20 },
  others: { fontSize: fontSize.xs },
  priceCol: { alignItems: 'flex-end', gap: 2 },
  plate: { paddingLeft: 10, paddingRight: 14, paddingVertical: 2 },
  plateText: { fontSize: fontSize.md, lineHeight: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  meta: { fontSize: fontSize.xs },
});
