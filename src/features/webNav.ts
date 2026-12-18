export type SectionKey = 'buscar' | 'favoritos' | 'novedades' | 'ajustes';

export const WEB_SECTIONS: { key: SectionKey; label: string; glyph: string }[] = [
  { key: 'buscar', label: 'Inicio', glyph: '⌂' },
  { key: 'favoritos', label: 'Favoritos', glyph: '★' },
  { key: 'novedades', label: 'Novedades', glyph: '✦' },
  { key: 'ajustes', label: 'Ajustes', glyph: '⚙' },
];

/** Sección activa según la ruta (la ficha, «Ver todo»… no marcan ninguna). */
export function activeSection(pathname: string, fav?: string): SectionKey | null {
  if (pathname === '/novedades') return 'novedades';
  if (pathname === '/ajustes') return 'ajustes';
  if (pathname === '/') return fav === '1' ? 'favoritos' : 'buscar';
  return null;
}
