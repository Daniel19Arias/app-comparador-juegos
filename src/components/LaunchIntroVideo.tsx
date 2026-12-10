import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useReducedMotion, useTheme } from '../theme/tokens';

let played = false; // una vez por arranque de la app (no al volver a montar)

// Un vídeo por tema: logo pequeño sobre el fondo plano de la app (#F2F2F7 en claro, #000 en oscuro), 2,25 s.
const VIDEO_LIGHT = require('../../assets/intro-light.mp4');
const VIDEO_DARK = require('../../assets/intro-dark.mp4');
const FADE_MS = 250;
/** Por si el vídeo no termina nunca (fallo de decodificación): la intro no puede bloquear la app. */
const FAILSAFE_MS = 4500;

/**
 * Animación de arranque en iPhone: la etiqueta con el mando y el «%» sobre el fondo de la app (vídeo sin sonido, 2,25 s).
 * Se salta tocando la pantalla y se desvanece hacia la app al terminar. Se omite con «reducir movimiento».
 * Los vídeos (`assets/intro-light.mp4` / `intro-dark.mp4`) salen de la animación original en canvas (`scripts/intro`).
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
  const { colors, isDark } = useTheme();
  const fade = useRef(new Animated.Value(1)).current;
  const leaving = useRef(false);
  const player = useVideoPlayer(isDark ? VIDEO_DARK : VIDEO_LIGHT, (p) => {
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
    <Animated.View style={[s.wrap, { opacity: fade, backgroundColor: colors.bg }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Pressable style={s.fill} onPress={leave} accessibilityRole="button" accessibilityLabel="Saltar la animación de inicio">
        <VideoView player={player} nativeControls={false} fullscreenOptions={{ enable: false }} allowsPictureInPicture={false} contentFit="cover" style={s.fill} />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, zIndex: 200 },
  fill: { ...StyleSheet.absoluteFill },
});
