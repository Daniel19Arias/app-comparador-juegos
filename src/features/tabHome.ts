/** Tocar «Inicio» estando ya en Inicio limpia la búsqueda y vuelve a la portada (la barra de pestañas vive fuera de la pantalla). */
const subs = new Set<() => void>();
export const onTabHome = (fn: () => void): (() => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export const pressTabHome = (): void => subs.forEach((fn) => fn());
