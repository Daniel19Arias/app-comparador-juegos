import { Linking, Platform } from 'react-native';
import { outboundName, sanitizeEvents } from '../features/track';

const FLUSH_MS = 5000;
let counts: Record<string, number> = {};
let timer: ReturnType<typeof setTimeout> | null = null;
let hooked = false;

function disabled(): boolean {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    const dnt = (navigator as Navigator & { doNotTrack?: string }).doNotTrack;
    if (dnt === '1') return true; // respeta «No rastrear»
  }
  return false;
}

async function flush(): Promise<void> {
  timer = null;
  const events = sanitizeEvents(counts);
  counts = {};
  if (Object.keys(events).length === 0) return;
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key) return;
  try {
    await fetch(`${base}/rest/v1/rpc/track_events`, {
      method: 'POST',
      keepalive: true,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_platform: Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web', p_events: events }),
    });
  } catch {
    /* sin red o sin la tabla: se pierde ese lote, nunca molesta */
  }
}

/** Cuenta un evento anónimo (+1). Se envía en lotes cada pocos segundos. Nunca lanza. */
export function track(name: string): void {
  if (disabled()) return;
  counts[name] = (counts[name] ?? 0) + 1;
  if (!timer) timer = setTimeout(() => { void flush(); }, FLUSH_MS);
}

/** Cuenta cada enlace que sale de la app (tienda, GitHub, etc.) sin tocar los ~20 sitios donde se abren. Idempotente. */
export function installTracking(): void {
  if (hooked) return;
  hooked = true;
  const original = Linking.openURL.bind(Linking);
  Linking.openURL = (url: string) => {
    const n = outboundName(url);
    if (n) track(n);
    return original(url);
  };
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(); });
  }
}
