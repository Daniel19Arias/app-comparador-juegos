import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { getAppStorage } from '../features/storage';
import { APP_SCHEME } from '../features/accountsConfig';
import { SESSION_KEY, authErrorMessage, isExpiring, parseSession, sessionFromFragment, sessionFromResponse, type Session } from '../features/session';

/** Cliente mínimo de Supabase Auth (GoTrue) por REST: sin dependencias nuevas ni módulos nativos. */
const cfg = () => ({
  base: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, ''),
  key: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim(),
});

export type AuthResult = { ok: true; session: Session | null; confirm?: boolean } | { ok: false; error: string };

let current: Session | null = null;
let loaded = false;
let decided = false; // `persist` ya fijó la sesión: una lectura del almacenamiento que termine después no la pisa
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

async function persist(s: Session | null): Promise<void> {
  loaded = true;
  decided = true; // lo que se acaba de decidir manda sobre lo que haya guardado
  current = s;
  emit();
  try {
    if (s) await getAppStorage().setItem(SESSION_KEY, JSON.stringify(s));
    else await getAppStorage().setItem(SESSION_KEY, '');
  } catch { /* sin almacenamiento: la sesión vive en memoria */ }
}

/** Carga la sesión guardada (una vez). */
export async function loadSession(): Promise<Session | null> {
  if (!loaded) {
    loaded = true;
    try {
      const stored = parseSession(await getAppStorage().getItem(SESSION_KEY));
      if (!decided) current = stored;
    } catch { if (!decided) current = null; }
    emit();
  }
  return current;
}

async function call(path: string, init: { method?: string; body?: unknown; token?: string }): Promise<{ status: number; body: unknown } | null> {
  const { base, key } = cfg();
  if (!base || !key) return null;
  try {
    const res = await fetch(`${base}${path}`, {
      method: init.method ?? 'POST',
      headers: { apikey: key, Authorization: `Bearer ${init.token ?? key}`, 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    let body: unknown = null;
    try { body = await res.json(); } catch { /* sin cuerpo */ }
    return { status: res.status, body };
  } catch {
    return null;
  }
}

const NET_ERR = 'Sin conexión con el servidor. Inténtalo de nuevo.';

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const r = await call('/auth/v1/token?grant_type=password', { body: { email: email.trim(), password } });
  if (!r) return { ok: false, error: NET_ERR };
  const s = r.status === 200 ? sessionFromResponse(r.body) : null;
  if (!s) return { ok: false, error: authErrorMessage(r.status, r.body) };
  await persist(s);
  return { ok: true, session: s };
}

export async function signUp(email: string, password: string): Promise<AuthResult> {
  const r = await call('/auth/v1/signup', { body: { email: email.trim(), password } });
  if (!r) return { ok: false, error: NET_ERR };
  if (r.status >= 400) return { ok: false, error: authErrorMessage(r.status, r.body) };
  const s = sessionFromResponse(r.body);
  if (s) { await persist(s); return { ok: true, session: s }; }
  return { ok: true, session: null, confirm: true }; // el proyecto exige confirmar el correo
}

export async function recoverPassword(email: string): Promise<{ ok: boolean; error?: string }> {
  const r = await call('/auth/v1/recover', { body: { email: email.trim() } });
  if (!r) return { ok: false, error: NET_ERR };
  return r.status < 400 ? { ok: true } : { ok: false, error: authErrorMessage(r.status, r.body) };
}

export async function signOut(): Promise<void> {
  const s = current;
  await persist(null);
  if (s) await call('/auth/v1/logout', { token: s.accessToken });
}

/** Borra la cuenta y todos sus datos del servidor (función `delete_my_account`) y cierra la sesión. */
export async function deleteAccount(): Promise<{ ok: boolean; error?: string }> {
  const s = await getValidSession();
  if (!s) return { ok: false, error: 'Inicia sesión de nuevo para borrar la cuenta.' };
  const r = await call('/rest/v1/rpc/delete_my_account', { token: s.accessToken, body: {} });
  if (!r || r.status >= 400) return { ok: false, error: 'No se pudo borrar. Inténtalo de nuevo.' };
  await persist(null);
  return { ok: true };
}

/** Sesión válida (renovándola si está a punto de caducar); null si no hay o no se pudo renovar. */
export async function getValidSession(): Promise<Session | null> {
  const s = await loadSession();
  if (!s) return null;
  if (!isExpiring(s)) return s;
  const r = await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: s.refreshToken } });
  if (!r) return s; // sin red: se intenta con la que hay
  const next = r.status === 200 ? sessionFromResponse(r.body) : null;
  if (!next) { await persist(null); return null; } // refresco rechazado: sesión caducada
  const withEmail = { ...next, email: next.email || s.email };
  await persist(withEmail);
  return withEmail;
}

/** URL de Supabase para entrar con Google; vuelve a la web o a la app (enlace profundo). */
export function googleAuthUrl(): string | null {
  const { base } = cfg();
  if (!base) return null;
  const redirect = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/cuenta` : `${APP_SCHEME}://cuenta`;
  return `${base}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirect)}`;
}

/** Acepta la sesión que trae el fragmento de una URL (vuelta de Google). Devuelve true si inició sesión. */
export async function acceptSessionFromUrl(url: string): Promise<boolean> {
  const s = sessionFromFragment(url);
  if (!s) return false;
  await persist(s);
  return true;
}

export function useSession(): { session: Session | null; ready: boolean } {
  const [session, setSession] = useState<Session | null>(current);
  const [ready, setReady] = useState(loaded);
  useEffect(() => {
    let alive = true;
    const sync = () => { if (alive) { setSession(current); setReady(true); } };
    listeners.add(sync);
    void loadSession().then(sync);
    return () => { alive = false; listeners.delete(sync); };
  }, []);
  return { session, ready };
}
