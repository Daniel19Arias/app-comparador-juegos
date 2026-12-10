import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useReducedMotion } from '../theme/tokens';

let played = false; // una vez por arranque de la app (no al volver a montar)

/** Color del fondo del vídeo: tapa la pantalla mientras carga el primer fotograma. */
const BG = '#0c0f24';
const FADE_MS = 350;
/** Por si el vídeo no termina nunca (fallo de decodificación): la intro no puede bloquear la app. */
const FAILSAFE_MS = 6000;

/**
 * Animación de arranque en iPhone: vídeo a pantalla completa (la etiqueta con el mando y el «%», 3,7 s, sin sonido).
 * Se salta tocando la pantalla y se desvanece hacia la app al terminar. Se omite con «reducir movimiento».
 * El vídeo (`assets/intro.mp4`) se generó fotograma a fotograma desde la animación original en canvas.
 */
export function LaunchIntroVideo() {
  const reduced = useReducedMotion();
  const [done, setDone] = useState(played);
  if (done || reduced) {
    played = true;
    return null;
  }
  return <Player onDone={() => { played = true; setDone(true); }} />;
}

function Player({ onDone }: { onDone: () => void }) {
  const fade = useRef(new Animated.Value(1)).current;
  const leaving = useRef(false);
  const player = useVideoPlayer(require('../../assets/intro.mp4'), (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });
  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    Animated.timing(fade, { toValue: 0, duration: FADE_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(onDone);
  };
  useEffect(() => {
    const end = player.addListener('playToEnd', leave);
    const status = player.addListener('statusChange', ({ status: s }) => { if (s === 'error') onDone(); });
    const timer = setTimeout(leave, FAILSAFE_MS);
    return () => { end.remove(); status.remove(); clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player]);
  return (
    <Animated.View style={[s.wrap, { opacity: fade }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Pressable style={s.fill} onPress={leave} accessibilityRole="button" accessibilityLabel="Saltar la animación de inicio">
        <VideoView player={player} nativeControls={false} allowsFullscreen={false} allowsPictureInPicture={false} contentFit="cover" style={s.fill} />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, zIndex: 200, backgroundColor: BG },
  fill: { ...StyleSheet.absoluteFillObject },
});
