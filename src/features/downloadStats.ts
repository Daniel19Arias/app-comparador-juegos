export interface DownloadCount { today: number; week: number; total: number }
export interface DownloadStats { ios: DownloadCount; android: DownloadCount }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown): DownloadCount | null => {
  if (!isObj(v)) return null;
  const { today, week, total } = v;
  return [today, week, total].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) ? { today, week, total } as DownloadCount : null;
};

/** Respuesta de `download_stats`; `null` si la cuenta no es la del dueño (el servidor no da nada) o el formato no cuadra. */
export function parseDownloadStats(json: unknown): DownloadStats | null {
  if (!isObj(json)) return null;
  const ios = count(json.ios);
  const android = count(json.android);
  return ios && android ? { ios, android } : null;
}

export const downloadLine = (c: DownloadCount): string => `Hoy ${c.today} · 7 días ${c.week} · Total ${c.total}`;
