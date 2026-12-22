import { useEffect, useState } from 'react';
import { DEMOS, DEMO_STEP_MS, type Demo } from './redeemDemo';

/** Reproductor de la demostración: empieza parada, avanza sola al reproducir y se detiene en el último paso o al tocarla. */
export function useRedeemDemo() {
  const [id, setId] = useState<Demo['id']>('epic');
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const demo = DEMOS.find((d) => d.id === id) ?? DEMOS[0];
  const last = demo.steps.length - 1;

  useEffect(() => {
    if (!playing) return;
    if (index >= last) { setPlaying(false); return; }
    const t = setTimeout(() => setIndex((i) => i + 1), DEMO_STEP_MS);
    return () => clearTimeout(t);
  }, [playing, index, last]);

  const go = (i: number) => { setPlaying(false); setIndex(Math.min(last, Math.max(0, i))); };
  return {
    demo,
    index,
    step: demo.steps[Math.min(index, last)],
    playing,
    last,
    go,
    select: (next: Demo['id']) => { setId(next); setIndex(0); setPlaying(false); },
    toggle: () => {
      if (!playing && index >= last) setIndex(0);
      setPlaying((p) => !p);
    },
  };
}
