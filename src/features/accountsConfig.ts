/**
 * Cuentas opcionales (Supabase Auth). Apagadas por defecto: no hay ninguna pantalla ni enlace hasta que se
 * pone `EXPO_PUBLIC_ACCOUNTS=1` (hace falta antes un contacto en el aviso legal y aplicar `0012_accounts.sql`).
 * El acceso con Google se enciende aparte con `EXPO_PUBLIC_GOOGLE_LOGIN=1` cuando está creado en Google Cloud.
 * (Expo solo sustituye `process.env.EXPO_PUBLIC_X` escrito literalmente.)
 */
export const ACCOUNTS_ENABLED = process.env.EXPO_PUBLIC_ACCOUNTS === '1';
export const GOOGLE_LOGIN_ENABLED = ACCOUNTS_ENABLED && process.env.EXPO_PUBLIC_GOOGLE_LOGIN === '1';

/** Esquema de enlace de la app (`scheme` de app.json) al que Supabase devuelve tras entrar con Google en nativo. */
export const APP_SCHEME = 'comparadorjuegos';

/**
 * Comentarios, errores y mejoras (`app/comentarios.tsx`). Apagado hasta aplicar `0013_feedback.sql` en Supabase:
 * sin la función `submit_feedback` el envío fallaría. Se enciende con `EXPO_PUBLIC_FEEDBACK=1`.
 */
export const FEEDBACK_ENABLED = process.env.EXPO_PUBLIC_FEEDBACK === '1';
