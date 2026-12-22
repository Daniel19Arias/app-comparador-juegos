import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { useRouter } from 'expo-router';
import { outboundName } from '../features/track';
import { track } from '../services/track';
import { visiblePage } from './focus';

type Anchor = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/** Clic normal con el botón izquierdo; los demás (Ctrl, rueda, Mayús…) los resuelve el navegador: otra pestaña, otra ventana. */
const plainClick = (e: MouseEvent) => !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** Enlace interno: un <a> de verdad que navega sin recargar. Si ya estás en esa página, vuelve arriba. */
export function A({ href, onClick, ...rest }: Anchor) {
  const router = useRouter();
  return (
    <a
      href={href}
      onClick={(e) => {
        onClick?.(e);
        if (!plainClick(e)) return;
        e.preventDefault();
        if (href === window.location.pathname + window.location.search) visiblePage()?.scrollTo({ top: 0, behavior: 'smooth' });
        else router.push(href as never);
      }}
      {...rest}
    />
  );
}

/** Enlace a una tienda u otra web: pestaña nueva y clic contado (solo el dominio). `sponsored`: enlace de afiliado. */
export function Out({ href, sponsored = false, onClick, ...rest }: Anchor & { sponsored?: boolean }) {
  return (
    <a
      href={href}
      target="_blank"
      rel={sponsored ? 'sponsored noopener' : 'noopener'}
      onClick={(e) => {
        onClick?.(e);
        const name = outboundName(href);
        if (name) track(name);
      }}
      {...rest}
    />
  );
}

/** Dirección de la ficha de un juego y de una búsqueda. */
export const gameHref = (key: string): string => `/juego/${encodeURIComponent(key)}`;
export const searchHref = (query: string): string => `/?q=${encodeURIComponent(query.trim())}`;
