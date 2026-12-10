import { useState } from 'react';
import { View, Pressable, Image, Text, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import type { Trailer } from '../features/trailer';
import { useTheme, fonts, fontSize } from '../theme/tokens';
import { tapLight } from '../lib/haptics';

function Player({ src }: { src: string }) {
  const player = useVideoPlayer(src, (p) => { p.play(); });
  return <VideoView player={player} nativeControls fullscreenOptions={{ enable: true }} contentFit="contain" style={s.video} />;
}

/** Tráiler dentro de la app: póster y, al pulsar, vídeo HLS con controles y pantalla completa. */
export function NativeTrailer({ trailer, title }: { trailer: Trailer; title: string }) {
  const { radius } = useTheme();
  const [playing, setPlaying] = useState(false);
  return (
    <View style={[s.box, { borderRadius: radius.cover }]}>
      {playing ? (
        <Player src={trailer.src} />
      ) : (
        <Pressable onPress={() => { tapLight(); setPlaying(true); }} accessibilityRole="button" accessibilityLabel={`Reproducir el tráiler de ${title}`} style={s.fill}>
          {trailer.poster ? <Image source={{ uri: trailer.poster }} resizeMode="cover" style={[s.fill, { opacity: 0.85 }]} /> : null}
          <View style={s.center}>
            <View style={s.disc}><Text style={s.tri}>▶</Text></View>
          </View>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { width: '100%', aspectRatio: 16 / 9, overflow: 'hidden', backgroundColor: '#000' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  video: { width: '100%', height: '100%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  disc: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  tri: { color: '#fff', fontSize: 26, fontFamily: fonts.body, paddingLeft: 4, fontWeight: '700' as const, lineHeight: fontSize.lg + 8 },
});
