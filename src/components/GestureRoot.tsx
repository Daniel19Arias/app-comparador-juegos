import type { ReactNode } from 'react';

/** En web no hay gestos de gesture-handler (ver GestureRoot.native.tsx). */
export function GestureRoot({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
