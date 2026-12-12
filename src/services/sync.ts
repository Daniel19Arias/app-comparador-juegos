import { useEffect, useState } from 'react';
import { getAppStorage, getRawStorage, onStorageWrite } from '../features/storage';
import { SYNC_KEYS, isSyncKey, mergeKey, type RemoteRow } from '../features/syncMerge';
import { ACCOUNTS_ENABLED } from '../features/accountsConfig';
import { getValidSession, loadSession } from './auth';

const META_KEY = 'sync.meta.v1';
const LAST_KEY = 'sync.last.v1';
const PUSH_DELAY_MS = 2500;

let applying = false; // mientras se aplican datos remotos no se cuentan como ediciones locales
let timer: ReturnType<typeof setTimeout> | null = null;
let tick = 0;
const listeners = new Set<() => void>();
export const bumpSyncTick = (): void => { tick += 1; listeners.forEach((l) => l()); };

/** Número que cambia cuando la sincronización trae datos nuevos: los hooks de favoritos, avisos y «ya lo tengo» recargan. */
export function useSyncTick(): number {
  const [t, setT] = useState(tick);
  useEffect(() => {
    const l = () => setT(tick);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return t;
}

async function readMeta(): Promise<Record<string, string>> {
  try { const d: unknown = JSON.parse((await getRawStorage().getItem(META_KEY)) ?? '{}'); return d && typeof d === 'object' ? (d as Record<string, string>) : {}; } catch { return {}; }
}
async function writeMeta(m: Record<string, string>): Promise<void> {
  try { await getRawStorage().setItem(META_KEY, JSON.stringify(m)); } catch { /* sin almacenamiento */ }
}

function restUrl(path: string): string | null {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  return base ? `${base}/rest/v1/${path}` : null;
}
const headers = (token: string): Record<string, string> => ({ apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '', Authorization: `Bearer ${token}`, 'content-type': 'application/json' });

export type SyncOutcome = 'ok' | 'no-session' | 'error';

/** Sincroniza ahora: baja lo remoto, lo fusiona con lo local, guarda y sube lo que corresponda. */
export async function syncNow(): Promise<SyncOutcome> {
  if (!ACCOUNTS_ENABLED) return 'no-session';
  const session = await getValidSession();
  if (!session) return 'no-session';
  const url = restUrl('user_data');
  if (!url) return 'error';
  try {
    const res = await fetch(`${url}?select=key,value,updated_at`, { headers: headers(session.accessToken) });
    if (!res.ok) return 'error';
    const rows: unknown = await res.json();
    const remote = new Map<string, RemoteRow>();
    if (Array.isArray(rows)) {
      for (const r of rows as { key?: unknown; value?: unknown; updated_at?: unknown }[]) {
        if (typeof r.key === 'string' && isSyncKey(r.key) && typeof r.value === 'string') remote.set(r.key, { value: r.value, updatedAt: String(r.updated_at ?? '') });
      }
    }
    const raw = getRawStorage();
    const meta = await readMeta();
    const now = new Date().toISOString();
    const upload: { key: string; value: string; updated_at: string }[] = [];
    let changedLocal = false;
    applying = true;
    try {
      for (const key of SYNC_KEYS) {
        const localRaw = await raw.getItem(key);
        const m = mergeKey(localRaw && localRaw !== '' ? localRaw : null, meta[key], remote.get(key));
        if (m.local !== null) { await raw.setItem(key, m.local); changedLocal = true; meta[key] = remote.get(key)?.updatedAt || now; }
        if (m.push !== null) { upload.push({ key, value: m.push, updated_at: now }); meta[key] = now; }
        if (m.local === null && m.push === null && meta[key] === undefined && localRaw) meta[key] = remote.get(key)?.updatedAt || now;
      }
    } finally { applying = false; }
    if (upload.length) {
      const up = await fetch(`${url}?on_conflict=user_id,key`, { method: 'POST', headers: { ...headers(session.accessToken), Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(upload) });
      if (!up.ok) return 'error';
    }
    await writeMeta(meta);
    try { await raw.setItem(LAST_KEY, now); } catch { /* da igual */ }
    if (changedLocal) bumpSyncTick();
    return 'ok';
  } catch {
    return 'error';
  }
}

/** Fecha de la última sincronización correcta (ISO) o null. */
export async function lastSync(): Promise<string | null> {
  try { return (await getRawStorage().getItem(LAST_KEY)) || null; } catch { return null; }
}

/** Borra la marca de sincronización (al cerrar sesión: lo local queda, pero ya no se compara con otra cuenta). */
export async function resetSyncState(): Promise<void> {
  try { await getRawStorage().setItem(META_KEY, '{}'); await getRawStorage().setItem(LAST_KEY, ''); } catch { /* da igual */ }
}

async function pushSoon(): Promise<void> {
  if (!(await loadSession())) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void syncNow(); }, PUSH_DELAY_MS);
}

let started = false;
/** Activa la sincronización: cada guardado local de una clave sincronizada se sube poco después; también al abrir la app. */
export function startSync(): void {
  if (started || !ACCOUNTS_ENABLED) return;
  started = true;
  onStorageWrite((key) => {
    if (applying || !isSyncKey(key)) return;
    void (async () => {
      const meta = await readMeta();
      meta[key] = new Date().toISOString();
      await writeMeta(meta);
      void pushSoon();
    })();
  });
  void syncNow();
}
