import { useEffect, useState } from 'react';
import { useGlobalSearchParams, usePathname } from 'expo-router';
import { useAlertBadge } from '../features/badgeStore';
import { COUNTRIES, countryByCode } from '../features/country';
import { useCountry } from '../features/useStoredState';
import { focusSearch, visiblePage } from './focus';
import { BrandMark, Ico } from './icons';
import { A } from './links';
import { SearchBox } from './SearchBox';
import { useMounted } from './useMounted';

const NAV = [
  { href: '/ofertas', text: 'Ofertas' },
  { href: '/gratis', text: 'Gratis' },
  { href: '/rebajas', text: 'Rebajas' },
  { href: '/novedades', text: 'Novedades' },
];

/** País de las tiendas: el selector del propio sistema, con aspecto de botón. */
function CountryPicker() {
  const [country, setCountry] = useCountry();
  const current = countryByCode(country);
  return (
    <label className="sel cc">
      <span aria-hidden="true">{current.code}<span className="cc-l muted"> {current.currency}</span></span>
      <Ico name="chevron-down" size={16} />
      <select aria-label="País de las tiendas" value={country} onChange={(e) => setCountry(e.target.value)}>
        {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.currency})</option>)}
      </select>
    </label>
  );
}

/** Qué se está viendo en `/`: la portada, unos resultados (`?q=`) o los favoritos (`?fav=1`). En el HTML del servidor, la portada. */
export function useIndexView(): 'home' | 'results' | 'favorites' | null {
  const path = usePathname();
  const { q, fav } = useGlobalSearchParams<{ q?: string; fav?: string }>();
  const mounted = useMounted();
  if (path !== '/') return null;
  if (!mounted) return 'home';
  return fav === '1' ? 'favorites' : q ? 'results' : 'home';
}

/** Cabecera de todas las páginas. Ordenador: secciones y buscador en una línea. Móvil: marca y, en la portada y los resultados, el buscador debajo. */
export function Header() {
  const path = usePathname();
  const view = useIndexView();
  const badge = useAlertBadge();
  const [open, setOpen] = useState(false); // buscador desplegado en pantallas sin sitio para tenerlo siempre
  useEffect(() => setOpen(false), [path, view]);
  useEffect(() => { if (open) focusSearch(); }, [open]);
  useEffect(() => {
    // «/» lleva al buscador, como en las webs de tiendas.
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t === document.body && ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) {
        visiblePage()?.focus({ preventScroll: true }); // el navegador desplaza la página con esa misma pulsación
        return;
      }
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || t?.closest('input,textarea,select,[contenteditable]')) return;
      e.preventDefault();
      if (!focusSearch()) setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const home = view === 'home';
  const results = view === 'results';
  return (
    <header className="hdr">
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); visiblePage()?.focus(); }}>Saltar al contenido</a>
      <div className="wrap hdr-in">
        <A className="brand" href="/"><BrandMark />Gangazo</A>
        <nav className="hdr-nav" aria-label="Principal">
          {NAV.map((n) => <A key={n.href} href={n.href} aria-current={path === n.href ? 'page' : undefined}>{n.text}</A>)}
        </nav>
        {!home && <div className="hdr-s"><SearchBox /></div>}
        <div className="hdr-a">
          {home && <button type="button" className="ib only-d" aria-label="Ir al buscador" onClick={focusSearch}><Ico name="search" /></button>}
          {!home && !results && (
            <button type="button" className="ib below-xl" aria-label={open ? 'Cerrar el buscador' : 'Abrir el buscador'} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
              <Ico name={open ? 'x' : 'search'} />
            </button>
          )}
          <A className="ib only-d" href="/?fav=1" aria-label={badge > 0 ? `Favoritos: ${badge} ${badge === 1 ? 'aviso cumplido' : 'avisos cumplidos'}` : 'Favoritos'} aria-current={view === 'favorites' ? 'page' : undefined}>
            <Ico name="bookmark" />
            {badge > 0 && <span className="badge" aria-hidden="true">{badge}</span>}
          </A>
          <A className="ib" href="/ajustes" aria-label="Ajustes" aria-current={path === '/ajustes' ? 'page' : undefined}><Ico name="settings" /></A>
          <CountryPicker />
        </div>
      </div>
      {(home || results || open) && <div className={home ? 'wrap hdr-row hdr-row-home' : 'wrap hdr-row'}><SearchBox /></div>}
    </header>
  );
}
