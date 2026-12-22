import { useEffect, useSyncExternalStore } from 'react';

/**
 * El buscador vive en la cabecera, que no pertenece a ninguna pantalla. Cuando la pantalla de resultados está a la vista presta aquí
 * su texto, y lo que se teclea en la cabecera busca en directo; en las demás pantallas no hay nada y Enter abre los resultados.
 */
export interface SearchBridge {
  text: string;
  setText: (text: string) => void;
  /** Busca ya, sin esperar a que se deje de teclear. */
  submit: (query: string) => void;
}

let current: SearchBridge | null = null;
const listeners = new Set<() => void>();
const set = (next: SearchBridge | null) => { current = next; listeners.forEach((f) => f()); };

/** Pantalla de resultados: presta su buscador mientras `active`. */
export function useLendSearch(bridge: SearchBridge, active: boolean): void {
  const { text, setText, submit } = bridge;
  useEffect(() => {
    if (!active) return;
    const mine = { text, setText, submit };
    set(mine);
    return () => { if (current === mine) set(null); };
  }, [active, text, setText, submit]);
}

export function useSearchBridge(): SearchBridge | null {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => current, () => null);
}
