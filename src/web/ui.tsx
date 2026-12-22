import { forwardRef, useCallback, useId, useRef, type ReactNode, type UIEventHandler } from 'react';
import { useFocusEffect } from 'expo-router';
import Head from 'expo-router/head';
import { CoverArt } from '../components/CoverArt';
import type { IconName } from '../components/iconPaths';
import type { CoverSize } from '../lib/imageSize';
import { useBoot } from './boot';
import { Footer } from './Footer';
import { Ico } from './icons';
import { A } from './links';
import { useFocused } from './useFocused';

type PageWidth = 'full' | 'text' | 'form';

interface FrameProps {
  /** Nombre de la página para lectores de pantalla (lo leen al entrar en ella). */
  label: string;
  width?: PageWidth;
  children: ReactNode;
}

/** Marco de una página: contenido y pie. Se desplaza por su cuenta porque Expo Router deja montadas las pantallas anteriores. */
export const PageFrame = forwardRef<HTMLElement, FrameProps & { onScroll?: UIEventHandler<HTMLElement> }>(function PageFrame({ label, width = 'full', children, onScroll }, ref) {
  return (
    <main ref={ref} id="contenido" className="page" tabIndex={-1} aria-label={label} onScroll={onScroll}>
      <div className={width === 'full' ? 'wrap body' : `wrap body w-${width}`}>{children}</div>
      <Footer />
    </main>
  );
});

let entered = false; // la primera página la abre el navegador: ahí no se toca el foco

/**
 * Página de la web. Al llegar a ella el foco pasa al contenido (el lector de pantalla lee su nombre) y al volver atrás se conserva
 * por dónde ibas. `title`: título de la pestaña cuando depende de lo que se ve (una búsqueda, los favoritos).
 */
export function Page({ title, ...frame }: FrameProps & { title?: string }) {
  return useBoot() ? <PageFrame {...frame} /> : <LivePage title={title} {...frame} />;
}

function LivePage({ title, ...frame }: FrameProps & { title?: string }) {
  const ref = useRef<HTMLElement>(null);
  const top = useRef(0);
  const focused = useFocused();
  useFocusEffect(useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (el.scrollTop !== top.current) el.scrollTop = top.current; // Firefox lo olvida al ocultar la pantalla
    if (entered && !document.activeElement?.closest('.hdr .sb')) el.focus({ preventScroll: true });
    entered = true;
  }, []));
  return (
    <>
      {focused && title ? <Head><title>{title}</title></Head> : null}
      <PageFrame ref={ref} {...frame} onScroll={(e) => { if (e.target === e.currentTarget && e.currentTarget.offsetParent) top.current = e.currentTarget.scrollTop; }} />
    </>
  );
}

/** Sección con título y, si hay más, su enlace a la derecha. */
export function Section({ title, sub, more, children, className = 'sec' }: { title: string; sub?: ReactNode; more?: { href: string; text: string }; children: ReactNode; className?: string }) {
  const id = useId();
  return (
    <section className={className} aria-labelledby={id}>
      <div className="sec-h">
        <div>
          <h2 className="h2" id={id}>{title}</h2>
          {sub && <p className="sec-p">{sub}</p>}
        </div>
        {more && <A className="more" href={more.href}>{more.text}<span className="vh">: {title}</span></A>}
      </div>
      {children}
    </section>
  );
}

/** Mensaje a toda la página o sección: vacío, error, sin resultados. `children`: botones para seguir. */
export function Message({ icon, title, text, level = 2, alert = false, children }: { icon: IconName; title: string; text?: ReactNode; level?: 1 | 2 | 3; alert?: boolean; children?: ReactNode }) {
  const Heading = `h${level}` as const;
  return (
    <div className="msg" role={alert ? 'alert' : undefined}>
      <Ico name={icon} size={32} />
      <Heading className={level === 1 ? 'h1' : 'h3'}>{title}</Heading>
      {text && <p>{text}</p>}
      {children && <div className="acts">{children}</div>}
    </div>
  );
}

/** Portada decorativa (el título va siempre escrito al lado). */
export function Cover({ uri, title, size = 'md', eager = false, className = '', children }: { uri?: string | null; title: string; size?: CoverSize; eager?: boolean; className?: string; children?: ReactNode }) {
  return (
    <div className={`cover ${className}`} aria-hidden="true">
      <CoverArt uri={uri} title={title} size={size} eager={eager} />
      {children}
    </div>
  );
}

/** «-95 %» con espacio que no se parte. */
export const pctText = (pct: number): string => `-${pct}\u00A0%`;

/** Precio de antes, tachado; el lector de pantalla dice «antes». */
export function Was({ children }: { children: string }) {
  return <s className="was"><span className="vh">antes </span>{children}</s>;
}

/** Huecos con la forma de lo que va a llegar: la página no salta al cargar. */
export function TileSkeletons({ count }: { count: number }) {
  return (
    <div className="tiles" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="tile">
          <div className="cover sk" />
          <div className="tile-b">
            <div className="tile-t"><div className="sk sk-t" style={{ width: '85%' }} /></div>
            <div className="tile-s"><div className="sk" style={{ width: '45%', height: 14, marginTop: 2 }} /></div>
            <div className="tile-p"><div className="sk" style={{ width: '55%', height: 24 }} /></div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RowSkeletons({ count, thumb = true }: { count: number; thumb?: boolean }) {
  return (
    <div className="rows" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="row">
          {thumb && <div className="cover thumb sk" />}
          <div className="grow">
            <div className="sk sk-t" style={{ width: '60%' }} />
            <div className="sk sk-t" style={{ width: '35%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
