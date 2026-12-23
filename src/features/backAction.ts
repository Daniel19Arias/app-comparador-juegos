export type BackAction = 'clear-search' | 'go-home' | 'exit';

/** Qué hace «atrás» en la pantalla principal de Android: primero cierra la búsqueda, luego vuelve de Favoritos a Inicio y, ya en Inicio, sale. */
export function homeBackAction(s: { query: string; favorites: boolean }): BackAction {
  if (s.favorites) return 'go-home';
  return s.query.trim() ? 'clear-search' : 'exit';
}
