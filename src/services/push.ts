import { Platform } from 'react-native';
import { parseSubscription, urlBase64ToBytes } from '../features/push';

const base = () => process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const anon = () => process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

async function rpc(name: string, body: object, timeoutMs = 6000): Promise<unknown> {
  const b = base();
  const k = anon();
  if (!b || !k) return null;
  const res = await fetch(`${b}/rest/v1/rpc/${name}`, {
    method: 'POST',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { apikey: k, Authorization: `Bearer ${k}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  return res.json();
}

export type PushState = 'unsupported' | 'off' | 'on' | 'denied';

/** Solo web con service worker, Push y Notification. Nunca lanza. */
export async function getPushState(): Promise<PushState> {
  try {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'unsupported';
    if ((await rpc('push_public_key', {})) == null) return 'unsupported'; // sin clave: el servidor aún no está listo
    if (Notification.permission === 'denied') return 'denied';
    return (await reg.pushManager.getSubscription()) ? 'on' : 'off';
  } catch {
    return 'unsupported';
  }
}

export async function enablePush(): Promise<PushState> {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const key = await rpc('push_public_key', {});
    if (!reg || typeof key !== 'string') return 'unsupported';
    if ((await Notification.requestPermission()) !== 'granted') return Notification.permission === 'denied' ? 'denied' : 'off';
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(key) as BufferSource });
    const keys = parseSubscription(sub.toJSON());
    const r = keys ? await rpc('subscribe_push', { p_endpoint: keys.endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth }) : null;
    if (r === 'ok') return 'on';
    await sub.unsubscribe();
    return 'off';
  } catch {
    return 'off';
  }
}

export async function disablePush(): Promise<PushState> {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await rpc('unsubscribe_push', { p_endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
  } catch {
    // sin suscripción que quitar
  }
  return 'off';
}
