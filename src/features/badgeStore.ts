import { useSyncExternalStore } from 'react';

// Contador de avisos cumplidos para la insignia de la pestaña Favoritos (la barra inferior vive fuera de la pantalla de inicio).
let count = 0;
const subs = new Set<() => void>();

export function setAlertBadge(n: number): void {
  if (n === count) return;
  count = n;
  subs.forEach((f) => f());
}

export function useAlertBadge(): number {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => count, () => 0);
}
