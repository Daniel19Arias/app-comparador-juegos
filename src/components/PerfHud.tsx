import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { usePerfHud } from '../features/perfHud';

/**
 * Medidor de rendimiento del hilo de JavaScript (diagnóstico, se activa en Ajustes): fotogramas por segundo y la peor
 * pausa del último segundo. Si baja de ~50 fps o hay pausas largas al hacer scroll, el cuello está en JS; si se
 * mantiene en 60 y aun así va a tirones, el cuello es el dibujado (GPU).
 */
export function PerfHud() {
  const [on] = usePerfHud();
  const [stat, setStat] = useState({ fps: 0, worst: 0 });
  const raf = useRef(0);
  useEffect(() => {
    if (!on) return;
    let frames = 0;
    let last = Date.now();
    let windowStart = last;
    let worst = 0;
    const tick = () => {
      const now = Date.now();
      worst = Math.max(worst, now - last);
      last = now;
      frames++;
      if (now - windowStart >= 1000) {
        setStat({ fps: Math.round((frames * 1000) / (now - windowStart)), worst });
        frames = 0;
        worst = 0;
        windowStart = now;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [on]);
  if (!on) return null;
  const bad = stat.fps < 50 || stat.worst > 100;
  return (
    <View pointerEvents="none" style={s.box}>
      <Text style={[s.text, { color: bad ? '#FF6B6B' : '#7CFF8A' }]}>JS {stat.fps} fps · pausa {stat.worst} ms</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { position: 'absolute', left: 8, top: 40, zIndex: 9999, backgroundColor: 'rgba(0,0,0,0.75)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  text: { fontSize: 12, fontWeight: '700' },
});
