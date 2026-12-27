import { parseDownloadStats, type DownloadStats } from '../features/downloadStats';
import { getValidSession } from './auth';

/** Clics en «Descargar la app». Quién puede verlos lo decide el servidor: a cualquier otra cuenta le responde null. Nunca lanza. */
export async function fetchDownloadStats(): Promise<DownloadStats | null> {
  const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!base || !key) return null;
  try {
    const session = await getValidSession();
    if (!session) return null;
    const res = await fetch(`${base}/rest/v1/rpc/download_stats`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${session.accessToken}`, 'content-type': 'application/json' },
      body: '{}',
    });
    return res.ok ? parseDownloadStats(await res.json()) : null;
  } catch {
    return null;
  }
}
