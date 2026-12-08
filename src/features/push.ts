/** Clave VAPID pública (base64url) → bytes para `pushManager.subscribe`. */
export function urlBase64ToBytes(b64: string): Uint8Array {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export interface PushKeys { endpoint: string; p256dh: string; auth: string }

/** Extrae endpoint y claves de `subscription.toJSON()`; null si falta algo. */
export function parseSubscription(json: unknown): PushKeys | null {
  if (typeof json !== 'object' || json === null) return null;
  const o = json as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const { endpoint } = o;
  const p256dh = o.keys?.p256dh;
  const auth = o.keys?.auth;
  return typeof endpoint === 'string' && endpoint.startsWith('https://') && typeof p256dh === 'string' && typeof auth === 'string' && p256dh && auth
    ? { endpoint, p256dh, auth }
    : null;
}
