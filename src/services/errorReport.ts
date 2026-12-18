import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { sanitizeError, shouldReport } from '../features/errorReport';

const TIMEOUT_MS = 8000;
const seen = new Set<string>();

/**
 * Envía un fallo de la app (solo iOS y Android) a la RPC `report_error`: mensaje y pila recortados, dónde ocurrió,
 * el sistema y la versión. Sin identificador del dispositivo ni datos personales. Nunca lanza ni molesta;
 * sin la migración 0017 falla en silencio.
 */
export async function reportError(error: unknown, where: string): Promise<void> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key) return;
  const info = sanitizeError(error);
  if (!shouldReport(info.message, seen)) return;
  seen.add(info.message);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    await fetch(`${base}/rest/v1/rpc/report_error`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        p_platform: Platform.OS,
        p_version: String(Constants.expoConfig?.version ?? '?').slice(0, 20),
        p_where: where.slice(0, 40),
        p_message: info.message,
        p_stack: info.stack,
      }),
    });
  } catch {
    /* sin red: se pierde este informe, nada más */
  } finally {
    clearTimeout(timer);
  }
}

/** Engancha los fallos de JavaScript no capturados (los de pantalla los recoge `ErrorBoundary`) conservando el manejador por defecto. */
export function installGlobalErrorReporting(): void {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
  const utils = (globalThis as { ErrorUtils?: { getGlobalHandler: () => (e: unknown, fatal?: boolean) => void; setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void } }).ErrorUtils;
  if (!utils) return;
  const previous = utils.getGlobalHandler();
  utils.setGlobalHandler((e, fatal) => {
    void reportError(e, fatal ? 'fatal' : 'global');
    previous(e, fatal);
  });
}
