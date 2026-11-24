import type { StoreId } from './types';

export type StoreErrorKind = 'http' | 'parse' | 'timeout' | 'network';

/** Error tipado de una tienda: permite mostrar un motivo legible en la UI. */
export class StoreError extends Error {
  kind: StoreErrorKind;
  store: StoreId;

  constructor(kind: StoreErrorKind, store: StoreId, message?: string) {
    super(message ?? `${store}: ${kind}`);
    this.name = 'StoreError';
    this.kind = kind;
    this.store = store;
  }
}

export const STORE_ERROR_MESSAGES: Record<StoreErrorKind, string> = {
  http: 'La tienda respondió con un error',
  parse: 'Respuesta inesperada de la tienda',
  timeout: 'Tiempo de espera agotado',
  network: 'Sin conexión con la tienda',
};
