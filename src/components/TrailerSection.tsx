import { createElement, useEffect, useState } from 'react';
import { View, Text, Pressable, Image, Linking, Platform, StyleSheet } from 'react-native';
import { fetchTrailer } from '../services/trailer';
import type { Trailer } from '../features/trailer';
import { useTheme, fonts, fontSize } from '../theme/tokens';

/** Tráiler del juego (de Steam). Web: reproductor con carga bajo demanda; nativo: abre el vídeo. Sin tráiler no se muestra nada. */
export function TrailerSection({ steamAppId, title }: { steamAppId: string | null; title: string }) {
  const { colors, radius } = useTheme();
  const [trailer, setTrailer] = useState<Trailer | null>(null);
  useEffect(() => {
    setTrailer(null);
    if (!steamAppId) return;
    const ctrl = new AbortController();
    fetchTrailer(steamAppId, ctrl.signal).then((t) => { if (!ctrl.signal.aborted) setTrailer(t); });
    return () => ctrl.abort();
  }, [steamAppId]);
  if (!trailer) return null;
  const h2 = { color: colors.text, fontFamily: fonts.display };
  return (
    <View>
      <Text accessibilityRole="header" style={[s.h2, h2]}>Tráiler</Text>
      {Platform.OS === 'web' ? (
        createElement(
          'video',
          {
            controls: true,
            preload: 'none',
            playsInline: true,
            poster: trailer.poster ?? undefined,
            'aria-label': `Tráiler de ${title}`,
            style: { width: '100%', maxHeight: 480, aspectRatio: '16 / 9', background: '#000', borderRadius: radius.cover, display: 'block' },
          },
          createElement('source', { src: trailer.src, type: trailer.type }),
        )
      ) : (
        <Pressable onPress={() => Linking.openURL(trailer.src)} accessibilityRole="link" accessibilityLabel={`Ver el tráiler de ${title}`}>
          {trailer.poster ? <Image source={{ uri: trailer.poster }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.cover }} /> : null}
          <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600', marginTop: 8 }}>Ver el tráiler</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  h2: { fontSize: fontSize.lg, fontWeight: '800', marginTop: 28, marginBottom: 8 },
});
