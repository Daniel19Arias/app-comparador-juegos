import type { ReactNode } from 'react';

/** En web no hay gesto de deslizar (el arrastre con ratón contaba como toque): solo la fila; se quita con su botón. */
export function SwipeToRemove({ children }: { actions: () => ReactNode; children: ReactNode }) {
  return <>{children}</>;
}
