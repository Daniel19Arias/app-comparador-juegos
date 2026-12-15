import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getRawStorage } from '../features/storage';
import { newDeviceId, pingDue, utcDay } from '../features/appPing';

const DEVICE_KEY = 'deviceid.v1';
const LAST_KEY = 'lastping.v1';
const TIMEOUT_MS = 8000;

/**
 * Cuenta la apertura de la app (solo iOS y Android; en web no hace nada: allí cuenta Vercel Web Analytics).
 * Una señal al día con un identificador aleatorio, el sistema y la versión (RPC `ping_app`). Nunca lanza ni molesta.
 * Estas claves no se sincronizan con la cuenta.
 */
export async function pingApp(): Promise<void> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key) return;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const storage = getRawStorage();
    const today = utcDay();
    if (!pingDue(await storage.getItem(LAST_KEY), today)) return;
    let device = await storage.getItem(DEVICE_KEY);
    if (!device || !/^[A-Za-z0-9]{16,64}$/.test(device)) {
      device = newDeviceId();
      await storage.setItem(DEVICE_KEY, device);
    }
    const res = await fetch(`${base}/rest/v1/rpc/ping_app`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_device: device, p_platform: Platform.OS, p_version: String(Constants.expoConfig?.version ?? '?').slice(0, 20) }),
    });
    if (res.ok) await storage.setItem(LAST_KEY, today);
  } catch {
    /* sin red o sin la tabla: se reintenta en la próxima apertura */
  } finally {
    clearTimeout(timer);
  }
}
