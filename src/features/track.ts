/** Seguimiento de uso anónimo: lógica pura (el envío está en services/track). Solo contadores: nunca títulos, búsquedas ni identificadores. */

const NAME_RE = /^[a-z0-9_]{2,40}$/;

/** Nombre de pantalla a partir de la ruta; sin la clave del juego ni parámetros. */
export function screenName(path: string): string {
  const p = (path.split('?')[0] ?? '').replace(/\/+$/, '') || '/';
  if (p === '/') return 'screen_inicio';
  const first = p.split('/').filter(Boolean)[0] ?? '';
  const slug = first.replace(/[^a-z0-9]+/gi, '_').toLowerCase().slice(0, 24);
  const name = slug === 'juego' ? 'screen_ficha' : `screen_${slug}`;
  return NAME_RE.test(name) ? name : 'screen_otra';
}

const HOSTS: [RegExp, string][] = [
  [/(^|\.)steampowered\.com$|(^|\.)steamcommunity\.com$/, 'steam'],
  [/(^|\.)epicgames\.com$/, 'epic'],
  [/(^|\.)gog\.com$/, 'gog'],
  [/(^|\.)playstation\.com$/, 'playstation'],
  [/(^|\.)xbox\.com$|(^|\.)microsoft\.com$/, 'xbox'],
  [/(^|\.)nintendo\.com$|(^|\.)nintendo\.es$/, 'nintendo'],
  [/(^|\.)instant-gaming\.com$/, 'instantgaming'],
  [/(^|\.)amazon\.[a-z.]+$|(^|\.)gaming\.amazon\.com$/, 'amazon'],
  [/(^|\.)github\.com$/, 'github'],
];

/** Nombre del evento de un enlace que sale de la app (solo el dominio, nunca la dirección entera). `null` = no medir (correo, etc.). */
export function outboundName(url: string): string | null {
  if (/^mailto:|^tel:/i.test(url)) return null;
  let host = '';
  let path = '';
  try { const u = new URL(url); host = u.hostname.toLowerCase(); path = u.pathname; } catch { return null; }
  if (!host) return null;
  // Los archivos de la app se cuentan aparte: son descargas, no visitas a GitHub.
  if (host === 'github.com' && path.endsWith('.ipa')) return 'download_ios';
  if (host === 'github.com' && path.endsWith('.apk')) return 'download_android';
  const hit = HOSTS.find(([re]) => re.test(host));
  return `out_${hit ? hit[1] : 'otro'}`;
}

/** Acumula contadores y los vacía en lotes. */
export function sanitizeEvents(counts: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(counts)) {
    if (NAME_RE.test(k) && Number.isFinite(v) && v > 0) out[k] = Math.min(Math.floor(v), 500);
  }
  return out;
}
