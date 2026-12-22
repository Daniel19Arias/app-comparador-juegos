import { useEffect } from 'react';
import { useAppearance } from '../features/appearance';
import { accentColor } from '../features/appearanceCore';
import { appleDark, appleLight, useTheme } from '../theme/tokens';

/** Lleva a la hoja de estilos (`css.ts`) el tema y el acento elegidos en Ajustes, y el color de la barra del navegador. */
export function useWebTheme(): void {
  const { isDark } = useTheme();
  const { scheme, accent } = useAppearance();
  useEffect(() => {
    const root = document.documentElement;
    if (scheme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', scheme);
    const link = accentColor(accent, isDark);
    const fill = accentColor(accent, false); // los botones llevan texto blanco: siempre el tono de día
    if (link && fill) {
      root.style.setProperty('--accent-link', link);
      root.style.setProperty('--accent-fill', fill);
    } else {
      root.style.removeProperty('--accent-link');
      root.style.removeProperty('--accent-fill');
    }
    const bar = (isDark ? appleDark : appleLight).surface;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = bar; });
  }, [isDark, scheme, accent]);
}
