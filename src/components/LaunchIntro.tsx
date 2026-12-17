import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text } from 'react-native';
import { LaunchIntroVideo } from './LaunchIntroVideo';
import { IOS, fonts, useReducedMotion, useTheme } from '../theme/tokens';

let played = false; // una vez por arranque de la app (no al volver a montar)

/** Web: `?nointro=1` salta la intro (la usan las grabaciones de marketing para no grabarla). */
const skipIntro = () => Platform.OS === 'web' && typeof location !== 'undefined' && /[?&]nointro=1\b/.test(location.search);

/** En iPhone se reproduce la animación del logotipo en vídeo (`LaunchIntroVideo`); en la web (`?ios=1`), la versión sencilla. */
export function LaunchIntro() {
  return Platform.OS === 'ios' ? <LaunchIntroVideo /> : <SpringIntro />;
}

/**
 * Animación de arranque sencilla (web con `?ios=1`): el logotipo entra con un resorte y un giro leve, aparece «Gangazo»
 * y todo se desvanece hacia la app. Continúa la pantalla de inicio estática del sistema. Dura ~1,6 s.
 */
function SpringIntro() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [done, setDone] = useState(!IOS || played || skipIntro());
  const mark = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (done) return;
    if (reduced) { played = true; setDone(true); return; }
    Animated.sequence([
      Animated.parallel([
        Animated.spring(mark, { toValue: 1, useNativeDriver: true, speed: 7, bounciness: 14 }),
        Animated.timing(word, { toValue: 1, duration: 500, delay: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]),
      Animated.delay(450),
      Animated.timing(out, { toValue: 0, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => { played = true; setDone(true); });
  }, [done, reduced, mark, word, out]);
  if (done) return null;
  return (
    <Animated.View style={[s.wrap, { backgroundColor: colors.bg, opacity: out }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ opacity: mark, transform: [{ scale: mark.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }, { rotate: mark.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) }] }}>
        <Image source={require('../../assets/brand-mark.png')} style={s.mark} />
      </Animated.View>
      <Animated.View style={{ opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
        <Text style={[s.word, { color: colors.text, fontFamily: fonts.display }]}>Gangazo</Text>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFillObject, zIndex: 200, alignItems: 'center', justifyContent: 'center', gap: 18 },
  mark: { width: 120, height: 120, borderRadius: 28 },
  word: { fontSize: 38, fontWeight: '800', letterSpacing: -1 },
});
