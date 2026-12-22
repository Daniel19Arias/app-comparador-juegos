import { useEffect, useState } from 'react';

/** false en el HTML del servidor y en la primera pasada del navegador (deben coincidir); true a partir de ahí. */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
