import type { ReactNode } from 'react';

/** Comprobación de actualizaciones por aire antes de mostrar `children` (la intro): solo app nativa; en web deja pasar. */
export function AutoUpdate({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
