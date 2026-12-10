/** Avisos locales en segundo plano: solo existen en la app nativa (ver `backgroundAlerts.native.ts`). */
export type BgResult = 'granted' | 'denied' | 'unsupported';

export const bgSupported = false;
export const isBackgroundEnabled = async (): Promise<boolean> => false;
export const enableBackground = async (): Promise<BgResult> => 'unsupported';
export const disableBackground = async (): Promise<void> => {};
/** Vuelve a registrar la tarea al abrir la app si el usuario la tenía activada. */
export const registerIfEnabled = async (): Promise<void> => {};
