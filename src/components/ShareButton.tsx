import { track } from '../services/track';
import { useState } from 'react';
import { View, Text, Pressable, Share, Platform, StyleSheet } from 'react-native';
import { Icon } from './Icon';
import { gameUrl, shareText } from '../features/share';
import { APPLE, useTheme, fonts, fontSize, focusRing, focusVisible, UNDERLINE } from '../theme/tokens';

/** «Compartir»: hoja de compartir del sistema; en web sin ella, copia el enlace al portapapeles. */
export function ShareButton({ gameKey, title, priceText, storeName, fill }: { gameKey: string; title: string; priceText: string | null; storeName: string | null; fill?: boolean }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const onShare = async () => {
    track('share_game');
    const text = shareText(title, priceText, storeName);
    const base = Platform.OS === 'web' && typeof location !== 'undefined' ? location.origin : undefined;
    const url = gameUrl(gameKey, base);
    try {
      if (Platform.OS === 'web') {
        const nav = navigator as Navigator & { share?: (d: { title: string; text: string; url: string }) => Promise<void> };
        if (nav.share) {
          await nav.share({ title, text, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        setMsg('Enlace copiado.');
      } else {
        await Share.share({ message: `${text}\n${url}`, url });
      }
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return; // cerró la hoja de compartir: no es un error
      setMsg('No se pudo compartir. Copia la dirección de la barra del navegador.');
    }
  };

  return (
    <View style={[s.wrap, fill && s.fillWrap]}>
      <Pressable
        onPress={onShare}
        onFocus={(e) => setFocused(focusVisible(e))}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={`Compartir ${title}`}
        style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: colors.surface, paddingHorizontal: 20 }, fill && s.fillBtn, focusRing(colors.focus, focused)]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {APPLE && <Icon symbol="square.and.arrow.up" glyph="↑" size={17} color={colors.focus} />}
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Compartir</Text>
        </View>
      </Pressable>
      {msg && <Text accessibilityLiveRegion="polite" style={[s.msg, { color: colors.textMuted, fontFamily: fonts.body }]}>{msg}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center' },
  fillWrap: { flex: 1, marginTop: 0 },
  fillBtn: { flex: 1, alignItems: 'center' },
  msg: { fontSize: fontSize.sm, lineHeight: 20 },
});
