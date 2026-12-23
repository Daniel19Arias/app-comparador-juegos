import type { ReactNode } from 'react';
import { usePathname } from 'expo-router';
import { relatedGames } from '../features/related';
import { metaForPath } from '../features/routeMeta';
import { titleForKey } from '../features/staticGames';
import { isStorePageId } from '../features/storePages';
import { BootContext } from './boot';
import { DealsPage, SalesPage, StorePage } from './Deals';
import { GamesPage, InstallPage, LegalPage, MethodPage, NotFoundPage } from './Docs';
import { FreePage } from './Free';
import { GameSkeleton } from './Game';
import { Home } from './Home';
import { A, gameHref } from './links';
import { NewsPage } from './News';
import { Page } from './ui';

const PAGES: Record<string, () => ReactNode> = {
  '/': () => <Home />,
  '/ofertas': () => <DealsPage />,
  '/gratis': () => <FreePage />,
  '/rebajas': () => <SalesPage />,
  '/novedades': () => <NewsPage />,
  '/juegos': () => <GamesPage />,
  '/metodo': () => <MethodPage />,
  '/instalar': () => <InstallPage />,
  '/legal': () => <LegalPage />,
};

/** Ficha antes de consultar las tiendas: nombre, qué se compara y enlaces a otros juegos. Sin precios: no se han pedido todavía. */
function GameShell({ gameKey }: { gameKey: string }) {
  const title = titleForKey(gameKey);
  return (
    <Page label={title ?? 'Ficha de juego'}>
      <nav className="crumbs" aria-label="Estás en"><A href="/">Inicio</A><span aria-hidden="true">›</span><A href="/juegos">Todos los juegos</A>{title && <><span aria-hidden="true">›</span><span aria-current="page">{title}</span></>}</nav>
      <h1 className="h1" style={{ marginBottom: 16 }}>{title ?? 'Ficha de juego'}</h1>
      <GameSkeleton gameKey={gameKey} />
      {title && (
        <>
          <p className="lead">Compara el precio de {title} en Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo, con sus descuentos y, si lo seguimos, su historial de precios.</p>
          <section className="sec" aria-labelledby="mas-juegos">
            <h2 className="h2" id="mas-juegos">Más juegos que comparamos</h2>
            <ul className="stores" role="list" style={{ marginTop: 12 }}>{relatedGames(gameKey, 8).map((g) => <li key={g.key}><A className="chip" href={gameHref(g.key)}>{g.title}</A></li>)}</ul>
          </section>
        </>
      )}
    </Page>
  );
}

function Content({ path }: { path: string }) {
  const page = PAGES[path];
  if (page) return page();
  if (path.startsWith('/juego/')) {
    let key = path.slice('/juego/'.length);
    try { key = decodeURIComponent(key); } catch { /* clave con % suelto: se usa tal cual */ }
    return <GameShell gameKey={key} />;
  }
  const store = path.startsWith('/tienda/') ? path.slice('/tienda/'.length) : '';
  if (isStorePageId(store)) return <StorePage store={store} />;
  const { h1, noindex } = metaForPath(path);
  // Ajustes, cuenta y comentarios dependen del dispositivo: aquí solo su título.
  return ['/ajustes', '/cuenta', '/comentarios'].includes(path) && noindex ? <Page label={h1} width="form"><h1 className="h1">{h1}</h1></Page> : <NotFoundPage />;
}

/**
 * Lo que lleva el HTML guardado al desplegar y la primera pasada del navegador: la página de verdad, sin nada que dependa de la fecha,
 * del dispositivo o de las tiendas. Se ve al momento, la leen los buscadores y no hay salto cuando la sustituye la app.
 */
export function Shell() {
  const path = usePathname().replace(/\/+$/, '') || '/';
  return <BootContext.Provider value><Content path={path} /></BootContext.Provider>;
}

