const DAY_MS = 86_400_000;
/** Un evento futuro se muestra si empieza dentro de este plazo. */
export const SALES_LOOKAHEAD_DAYS = 60;
const MAX_SHOWN = 3;

export interface SaleEvent {
  title: string;
  kind: 'sale' | 'fest';
  from: number; // ms epoch, inicio del día UTC
  until: number; // ms epoch, inicio del último día UTC (incluido)
  url: string | null;
}

export interface SaleShown extends SaleEvent {
  active: boolean;
  /** «Termina hoy», «Termina en 5 días», «Empieza mañana», «Empieza en 8 días». */
  status: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const day = (v: unknown): number | null => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isFinite(t) ? t : null;
};

const plural = (n: number) => (n === 1 ? '1 día' : `${n} días`);

/** Valida data/sales.json y devuelve lo que toca mostrar en `now`: primero lo vigente, luego lo que empieza pronto. */
export function parseSales(json: unknown, now: number): SaleShown[] {
  const raw = isObj(json) && Array.isArray(json.events) ? json.events : [];
  const today = Math.floor(now / DAY_MS) * DAY_MS;
  const out: SaleShown[] = [];
  for (const e of raw) {
    if (!isObj(e) || typeof e.title !== 'string' || !e.title.trim()) continue;
    const from = day(e.from);
    const until = day(e.until);
    if (from == null || until == null || until < from) continue;
    const kind = e.kind === 'fest' ? 'fest' : 'sale';
    const url = typeof e.url === 'string' && /^https:\/\//.test(e.url) ? e.url : null;
    if (today > until) continue; // ya pasó
    const active = today >= from;
    let status: string;
    if (active) {
      const left = Math.round((until - today) / DAY_MS);
      status = left === 0 ? 'Termina hoy' : left === 1 ? 'Termina mañana' : `Termina en ${plural(left)}`;
    } else {
      const to = Math.round((from - today) / DAY_MS);
      if (to > SALES_LOOKAHEAD_DAYS) continue;
      status = to === 1 ? 'Empieza mañana' : `Empieza en ${plural(to)}`;
    }
    out.push({ title: e.title.trim(), kind, from, until, url, active, status });
  }
  out.sort((a, b) => Number(b.active) - Number(a.active) || a.from - b.from);
  return out.slice(0, MAX_SHOWN);
}

/** «17 dic – 4 ene» (UTC). */
export function saleRange(e: Pick<SaleEvent, 'from' | 'until'>): string {
  const f = (t: number) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${f(e.from)} – ${f(e.until)}`;
}

/** «Las rebajas de invierno de Steam terminan el 4 ene 2027.» si hay unas rebajas en marcha; si no, null. */
export function saleEndsText(events: SaleShown[]): string | null {
  const sale = events.find((e) => e.active && e.kind === 'sale');
  if (!sale) return null;
  const date = new Date(sale.until).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  // «Rebajas de invierno de Steam» → «Las rebajas de invierno de Steam terminan el…».
  return /^rebajas\b/i.test(sale.title) ? `Las ${sale.title.charAt(0).toLowerCase()}${sale.title.slice(1)} terminan el ${date}.` : `${sale.title} termina el ${date}.`;
}

/** Cuenta atrás de un lanzamiento con fecha confirmada: «faltan 76 días», «mañana», «hoy». null si no aplica. */
export function releaseCountdown(releaseDate: string | null, confirmed: boolean, today: string = new Date().toISOString().slice(0, 10)): string | null {
  if (!releaseDate || !confirmed || releaseDate < today) return null;
  const n = Math.round((Date.parse(`${releaseDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / DAY_MS);
  if (n === 0) return 'sale hoy';
  if (n === 1) return 'sale mañana';
  return n <= 365 ? `faltan ${n} días` : null;
}
