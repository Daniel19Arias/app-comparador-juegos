/**
 * Claves locales que se sincronizan con la cuenta: datos (favoritos, avisos, «ya lo tengo», búsquedas recientes)
 * y ajustes (país, orden y vista de listas, orden de favoritos, aviso de favoritos, bienvenida vista).
 * La lista debe coincidir con el `check` de `user_data.key` (migraciones 0012 y 0015).
 */
export const SYNC_KEYS = [
  'favorites.v1', 'alerts.v1', 'owned.v1',
  'searches.v1', 'country.v1', 'listprefs.v1', 'view.v1', 'favsort.v1', 'favalerts.v1', 'onboarded.v1', 'appearance.v1',
] as const;
export type SyncKey = (typeof SYNC_KEYS)[number];
export const isSyncKey = (k: string): k is SyncKey => (SYNC_KEYS as readonly string[]).includes(k);

export interface RemoteRow { value: string; updatedAt: string }
export interface MergeResult {
  /** Valor que debe quedar en local (null = no tocar). */
  local: string | null;
  /** Valor que debe subirse (null = no subir nada). */
  push: string | null;
}

function parseArray(raw: string | null | undefined): unknown[] | null {
  if (!raw) return null;
  try { const d: unknown = JSON.parse(raw); return Array.isArray(d) ? d : null; } catch { return null; }
}

/** Une dos listas conservando el orden (primero lo local) y sin duplicados por `key` (objetos) o por valor (textos). */
export function unionLists(a: unknown[], b: unknown[]): unknown[] {
  const idOf = (x: unknown): string => (x && typeof x === 'object' && typeof (x as { key?: unknown }).key === 'string' ? (x as { key: string }).key : JSON.stringify(x));
  const seen = new Set<string>();
  const out: unknown[] = [];
  for (const x of [...a, ...b]) {
    const id = idOf(x);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(x);
  }
  return out;
}

/**
 * Decide qué hacer con una clave al sincronizar.
 * - Sin dato remoto: se sube lo local.
 * - Sin dato local: se toma lo remoto.
 * - Con ambos: gana el más reciente. Si lo local nunca se editó con la cuenta iniciada (`localTs` indefinido,
 *   p. ej. datos de antes de crear la cuenta), se UNEN las listas para no perder nada.
 */
export function mergeKey(localRaw: string | null, localTs: string | undefined, remote: RemoteRow | undefined): MergeResult {
  if (!remote) return { local: null, push: localRaw };
  if (localRaw == null) return { local: remote.value, push: null };
  if (localRaw === remote.value) return { local: null, push: null };
  if (localTs === undefined) {
    const l = parseArray(localRaw);
    const r = parseArray(remote.value);
    if (l && r) {
      const merged = JSON.stringify(unionLists(l, r));
      return { local: merged === localRaw ? null : merged, push: merged === remote.value ? null : merged };
    }
    return { local: remote.value, push: null };
  }
  const lt = Date.parse(localTs);
  const rt = Date.parse(remote.updatedAt);
  if (Number.isNaN(rt) || lt > rt) return { local: null, push: localRaw };
  if (lt < rt) return { local: remote.value, push: null };
  return { local: null, push: null };
}
