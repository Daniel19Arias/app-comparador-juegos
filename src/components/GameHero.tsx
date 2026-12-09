import { useState } from 'react';
import { View, Text, Linking, StyleSheet, type PressableStateCallbackType } from 'react-native';
import type { GameResult } from '../services/grouping';
import { savingsPercent } from '../features/filters';
import { formatMoney, spokenBestPrice } from '../features/money';
import { STORE_NAMES } from '../theme/stores';
import { CoverArt } from './CoverArt';
import { useTheme, useDepth, fonts, fontSize, focusRing, focusVisible, APPLE } from '../theme/tokens';
import { PressableScale } from './PressableScale';
import { useCountUp } from './useCountUp';
import { tapLight } from '../lib/haptics';
import { Scrim, SavingTag, PricePlate, StoreChip } from './Plates';

/** Portada con el mejor precio y la tienda encima, y un botón principal que abre esa tienda. */
export function GameHero({ game, historicLow = false }: { game: GameResult; historicLow?: boolean }) {
  const { colors, radius, isDark } = useTheme();
  const depth = useDepth();
  const [focused, setFocused] = useState(false);
  const best = game.best;
  const counted = useCountUp(best?.price ?? 0);
  const saving = savingsPercent(game);
  const store = best ? STORE_NAMES[best.store] : '';
  const priced = best && best.price != null;
  // Texto sobre el botón de tinta: en claro papel blanco; en oscuro el negro del fondo.
  const onFocus = isDark ? '#111111' : '#FFFFFF';

  return (
    <View>
      <View style={[s.cover, { borderRadius: radius.cover, backgroundColor: colors.surfaceAlt }, historicLow && { borderWidth: 3, borderColor: colors.signal }]}>
        <CoverArt uri={game.imageUrl} title={game.title} size="lg" label={false} />
        {priced && (
          <>
            <Scrim />
            {saving != null && <SavingTag pct={saving} />}
            <PricePlate
              text={formatMoney(APPLE ? counted : (best.price as number), best.currency)}
              label={spokenBestPrice(best.price as number, best.currency, store, saving)}
              narrow={false}
            />
            <StoreChip name={store} top={false} />
          </>
        )}
      </View>

      {best && (
        <View style={[s.ctaWrap, APPLE && depth.glow(colors.focus)]}>
          <PressableScale
            onPress={() => { tapLight(); Linking.openURL(best.url); }}
            onFocus={(e) => setFocused(focusVisible(e))}
            onBlur={() => setFocused(false)}
            accessibilityRole="link"
            accessibilityLabel={`Ir a ${store}${priced ? ` y comprar por ${formatMoney(best.price as number, best.currency)}` : ''}`}
            style={(st: PressableStateCallbackType & { hovered?: boolean }) => [
              s.cta,
              { backgroundColor: colors.focus, borderRadius: radius.row, opacity: st.hovered || st.pressed ? 0.9 : 1 },
              APPLE && { overflow: 'hidden' as const, minHeight: 54 },
              focusRing(colors.text, focused),
            ]}
          >
            {APPLE && <View pointerEvents="none" style={[s.sheenFine, { borderRadius: radius.row }]} />}
            <Text style={{ color: APPLE ? '#FFFFFF' : onFocus, fontFamily: fonts.body, fontSize: APPLE ? 17 : fontSize.md, fontWeight: '700', letterSpacing: APPLE ? -0.2 : 0 }}>
              {APPLE && priced ? `Comprar en ${store} · ${formatMoney(best.price as number, best.currency)}` : `Ir a ${store}`}
            </Text>
          </PressableScale>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  ctaWrap: { borderRadius: 12 },
  sheenFine: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)', borderBottomColor: 'rgba(0,0,0,0.12)' },
  cover: { width: '100%', aspectRatio: 460 / 215, overflow: 'hidden', marginTop: 8 },
  fill: { width: '100%', height: '100%' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cta: { minHeight: 48, marginTop: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});
