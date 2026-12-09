import type { Trailer } from '../features/trailer';

/** Reproductor nativo (solo iPhone/Android); en web se usa el de TrailerSection. */
export function NativeTrailer(_props: { trailer: Trailer; title: string }) {
  return null;
}
