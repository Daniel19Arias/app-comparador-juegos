/** Medición anónima de la app móvil: una señal al día por dispositivo (lógica pura; el envío está en services/appPing). */

/** ¿Toca enviar? `last` = día (AAAA-MM-DD, UTC) del último envío correcto. */
export function pingDue(last: string | null | undefined, today: string): boolean {
  return last !== today;
}

/** Día en UTC como AAAA-MM-DD. */
export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Identificador aleatorio de 32 caracteres (letras y dígitos). No se deriva de nada del dispositivo ni de la cuenta. */
export function newDeviceId(rand: () => number = Math.random): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  for (let i = 0; i < 32; i++) id += chars[Math.floor(rand() * chars.length) % chars.length];
  return id;
}
