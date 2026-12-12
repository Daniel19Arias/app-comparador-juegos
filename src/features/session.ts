/** Sesión de Supabase Auth guardada en el dispositivo. Lógica pura (sin red) para poder probarla. */
export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Segundos desde epoch en los que caduca el token de acceso. */
  expiresAt: number;
  email: string;
}

export const SESSION_KEY = 'session.v1';

/** Sesión a partir de la respuesta de GoTrue (`/token`, `/signup`). null si no trae tokens. */
export function sessionFromResponse(body: unknown, nowSec = Math.floor(Date.now() / 1000)): Session | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const access = b.access_token;
  const refresh = b.refresh_token;
  if (typeof access !== 'string' || typeof refresh !== 'string' || !access || !refresh) return null;
  const user = b.user && typeof b.user === 'object' ? (b.user as Record<string, unknown>) : {};
  const expiresAt = typeof b.expires_at === 'number' ? b.expires_at : nowSec + (typeof b.expires_in === 'number' ? b.expires_in : 3600);
  return { accessToken: access, refreshToken: refresh, expiresAt, email: typeof user.email === 'string' ? user.email : '' };
}

/** Sesión a partir del fragmento `#access_token=…&refresh_token=…` con el que vuelve el acceso con Google. */
export function sessionFromFragment(url: string, nowSec = Math.floor(Date.now() / 1000)): Session | null {
  const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : '';
  if (!hash) return null;
  const p = new URLSearchParams(hash);
  const access = p.get('access_token');
  const refresh = p.get('refresh_token');
  if (!access || !refresh) return null;
  const exp = Number(p.get('expires_at'));
  const expIn = Number(p.get('expires_in'));
  const expiresAt = Number.isFinite(exp) && exp > 0 ? exp : nowSec + (Number.isFinite(expIn) && expIn > 0 ? expIn : 3600);
  return { accessToken: access, refreshToken: refresh, expiresAt, email: emailFromJwt(access) };
}

/** Correo del payload del JWT (solo para mostrarlo; no se verifica nada). */
export function emailFromJwt(token: string): string {
  try {
    const part = token.split('.')[1];
    if (!part) return '';
    const json = typeof atob === 'function' ? atob(part.replace(/-/g, '+').replace(/_/g, '/')) : '';
    const data = JSON.parse(json) as { email?: unknown };
    return typeof data.email === 'string' ? data.email : '';
  } catch {
    return '';
  }
}

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<Session>;
    if (typeof d.accessToken === 'string' && typeof d.refreshToken === 'string' && typeof d.expiresAt === 'number') {
      return { accessToken: d.accessToken, refreshToken: d.refreshToken, expiresAt: d.expiresAt, email: typeof d.email === 'string' ? d.email : '' };
    }
  } catch {
    // JSON dañado: sin sesión
  }
  return null;
}

/** ¿Caduca en menos de `marginSec`? Entonces conviene renovarlo antes de usarlo. */
export const isExpiring = (s: Session, nowSec = Math.floor(Date.now() / 1000), marginSec = 60): boolean => s.expiresAt - nowSec < marginSec;

/** Mensaje en español para un error de GoTrue (nunca expone texto técnico en inglés tal cual). */
export function authErrorMessage(status: number, body: unknown): string {
  const b = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const code = String(b.error_code ?? b.code ?? '');
  const text = String(b.msg ?? b.error_description ?? b.message ?? '').toLowerCase();
  if (code === 'invalid_credentials' || text.includes('invalid login')) return 'Correo o contraseña incorrectos.';
  if (code === 'email_not_confirmed' || text.includes('not confirmed')) return 'Confirma tu correo: te hemos enviado un enlace.';
  if (code === 'user_already_exists' || text.includes('already registered')) return 'Ese correo ya tiene cuenta. Prueba a entrar.';
  if (code === 'weak_password' || text.includes('password')) return 'La contraseña es demasiado débil (mínimo 8 caracteres).';
  if (code === 'over_email_send_rate_limit' || status === 429) return 'Demasiados intentos. Espera unos minutos.';
  if (text.includes('email') && text.includes('invalid')) return 'Ese correo no parece válido.';
  return 'No se pudo completar. Inténtalo de nuevo.';
}

export const isValidEmail = (e: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
export const isValidPassword = (p: string): boolean => p.length >= 8 && p.length <= 72;
