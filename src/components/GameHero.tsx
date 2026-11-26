import { useState } from 'react';
import { View, Text, Image, Pressable, Linking, StyleSheet, type PressableStateCallbackType } from 'react-native';
import type { GameResult } from '../services/grouping';
import { savingsPercent } from '../features/filters';
import { formatMoney, spokenBestPrice } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import { useTheme, fonts, fontSize, focusRing, focusVisible } from '../theme/tokens';
import { Scrim, SavingTag, PricePlate, StoreChip, LowTag } from './Plates';

/** Portada con el mejor precio y la tienda encima, y un botón principal que abre esa tienda. */
export function GameHero({ game, historicLow = false }: { game: GameResult; historicLow?: boolean }) {
  const { colors, radius, isDark } = useTheme();
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const best = game.best;
  const saving = savingsPercent(game);
  const showImage = !!game.imageUrl && !failed;
  const store = best ? STORE_NAMES[best.store] : '';
  const priced = best && best.price != null;
  // Texto sobre el color de foco: cian oscuro -> texto del fondo oscuro; azul claro -> blanco.
  const onFocus = isDark ? '#0F1422' : '#FFFFFF';

  return (
    <View>
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }, historicLow && { borderWidth: 3, borderColor: colors.signal }]}>
        {showImage ? (
          <Image source={{ uri: game.imageUrl }} style={s.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />
        ) : (
          <View style={[s.fill, s.center]}>
            <Text style={{ color: colors.textMuted, fontFamily: fonts.display, fontSize: fontSize.xxl, fontWeight: '700' }}>
              {game.title.trim().charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
        )}
        {priced && (
          <>
            <Scrim />
            {saving != null && <SavingTag pct={saving} />}
            <PricePlate
              text={formatMoney(best.price as number, best.currency)}
              label={spokenBestPrice(best.price as number, best.currency, store, saving)}
              narrow={false}
            />
            <StoreChip name={store} top={false} />
            {historicLow && <LowTag />}
          </>
        )}
      </View>

      {best && (
        <Pressable
          onPress={() => Linking.openURL(best.url)}
          onFocus={(e) => setFocused(focusVisible(e))}
          onBlur={() => setFocused(false)}
          accessibilityRole="link"
          accessibilityLabel={`Ir a ${store}${priced ? ` y comprar por ${formatMoney(best.price as number, best.currency)}` : ''}`}
          style={(st: PressableStateCallbackType & { hovered?: boolean }) => [
            s.cta,
            { backgroundColor: colors.focus, borderRadius: radius.row, opacity: st.hovered || st.pressed ? 0.88 : 1 },
            focusRing(colors.text, focused),
          ]}
        >
          <Text style={{ color: onFocus, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>Ir a {store}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden', marginTop: 8 },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cta: { minHeight: 48, marginTop: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});
