import { useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

/**
 * Pinta `children` solo en el cliente. En la web prerenderizada el servidor y la primera pasada del navegador dibujan
 * `fallback` (idéntico), y al montar entra la app completa: así no hay diferencias de hidratación con lo que depende
 * del navegador (ancho de ventana, tema, `localStorage`, fechas…). En nativo no hay prerenderizado: pinta enseguida.
 */
export function ClientOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const [mounted, setMounted] = useState(Platform.OS !== 'web');
  useEffect(() => setMounted(true), []);
  return <>{mounted ? children : fallback}</>;
}
