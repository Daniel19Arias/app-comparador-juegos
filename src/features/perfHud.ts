import { useEffect, useState } from 'react';
import { getAppStorage } from './storage';
import { publishLive, subscribeLive } from './liveData';

/** Medidor de rendimiento (diagnóstico). Solo en este dispositivo; no se sincroniza con la cuenta. */
export const PERF_HUD_KEY = 'perfhud.v1';
const me = {};

export function usePerfHud(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    void Promise.resolve(getAppStorage().getItem(PERF_HUD_KEY)).then((v) => { if (alive) setOn(v === '1'); }).catch(() => {});
    const off = subscribeLive(PERF_HUD_KEY, (v) => setOn(v === true));
    return () => { alive = false; off(); };
  }, []);
  const set = (next: boolean) => {
    setOn(next);
    void Promise.resolve(getAppStorage().setItem(PERF_HUD_KEY, next ? '1' : '0')).catch(() => {});
    publishLive(PERF_HUD_KEY, next, me);
  };
  return [on, set];
}
