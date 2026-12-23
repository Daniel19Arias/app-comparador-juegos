import { useMemo } from 'react';
import salesJson from '../../data/sales.json';
import { TOP_MIN_PCT } from '../services/deals';
import { normalizeTitle } from '../services/grouping';
import { showcaseDeals } from '../features/dealList';
import { latestSeen } from '../features/deals';
import { updatedText } from '../features/freshness';
import { formatMoney } from '../features/money';
import { mergeUpcoming } from '../features/releases';
import { parseSales, saleRange } from '../features/sales';
import { STORE_PAGE_IDS } from '../features/storePages';
import { titleForKey } from '../features/staticGames';
import { useAlerts, useCountry, useFavorites } from '../features/useStoredState';
import { STORE_NAMES } from '../theme/stores';
import { AlertHits } from './AlertHits';
import { useBoot } from './boot';
import { PopularGames } from './Docs';
import { focusSearch } from './focus';
import { FreeCard, FreeSkeleton } from './FreeCard';
import { PrimeRows } from './Free';
import { useFreeGames, useReleases, useTopDeals, useTopSellers } from '../features/feeds';
import { Ico, StoreMark } from './icons';
import { A, gameHref } from './links';
import { MANUAL_RELEASES, UpcomingRow } from './News';
import { SearchBox } from './SearchBox';
import { DealGrid, Tile } from './Tile';
import { Message, Page, RowSkeletons, Section, TileSkeletons } from './ui';
import { useMounted } from './useMounted';

const DEALS_SHOWN = 8;
const SELLERS_SHOWN = 4;
const ROWS_SHOWN = 3;

function FreeToday() {
  const { data, failed, retry } = useFreeGames();
  return (
    <Section className="hero-f" title="Gratis hoy" more={{ href: '/gratis#canje', text: 'Cómo canjear' }}>
      {data === null && !failed && <><p className="vh" role="status">Comprobando el gratis de hoy…</p><FreeSkeleton /></>}
      {failed && (
        <div className="card"><Message icon="gift" level={3} title="No hemos podido comprobar el gratis de hoy"><button type="button" className="btn btn-s" onClick={retry}>Reintentar</button></Message></div>
      )}
      {data?.length === 0 && (
        <div className="card"><Message icon="gift" level={3} title="Ahora mismo no hay ningún juego gratis" text="Epic Games cambia sus regalos con frecuencia: vuelve a mirar más tarde." /></div>
      )}
      {data?.slice(0, 3).map((g, i) => <FreeCard key={g.key} game={g} compact={i > 0} eager={i === 0} />)}
    </Section>
  );
}

function TopSellers({ country }: { country: string }) {
  const { data } = useTopSellers(country);
  if (data?.length === 0) return null;
  return (
    <Section title="Más vendidos en Steam" sub="Compáralos con el resto de tiendas.">
      {data === null ? <TileSkeletons count={SELLERS_SHOWN} /> : (
        <ul className="tiles" role="list">
          {data.slice(0, SELLERS_SHOWN).map((g, i) => (
            <Tile
              key={g.id}
              href={gameHref(normalizeTitle(g.title))}
              title={g.title}
              uri={g.imageUrl}
              meta={`Número ${i + 1} en ventas`}
              price={g.price != null ? formatMoney(g.price, g.currency) : 'Gratis'}
              pct={g.discountPct > 0 ? g.discountPct : null}
            />
          ))}
        </ul>
      )}
    </Section>
  );
}

/** Rebajas oficiales de Steam en marcha o a punto de empezar. */
function SaleBand() {
  const mounted = useMounted();
  const event = useMemo(() => (mounted ? parseSales(salesJson, Date.now())[0] : undefined), [mounted]);
  if (!event) return null;
  return (
    <section className="sec" aria-label="Rebajas de Steam">
      <A className="card band" href="/rebajas">
        <StoreMark store="steam" />
        <span className="grow"><span className="row-t">{event.title}</span><br /><span className="sm muted">{saleRange(event)}</span></span>
        <span className={event.active ? 'pill' : 'pill pill-q'}>{event.status}</span>
        <Ico name="chevron-right" />
      </A>
    </section>
  );
}

function Prime() {
  return (
    <Section className="" title="Con Amazon Prime" sub="Solo para quien ya paga Prime." more={{ href: '/gratis#prime', text: 'Ver todos' }}>
      <PrimeRows limit={ROWS_SHOWN} />
    </Section>
  );
}

function Upcoming() {
  const { data } = useReleases();
  const mounted = useMounted();
  // En la portada, solo juegos conocidos: los de la lista manual y los que seguimos.
  const rows = useMemo(() => {
    const known = (data ?? []).filter((r) => titleForKey(r.title));
    return mounted ? mergeUpcoming(MANUAL_RELEASES, known).filter((r) => r.releaseDate).slice(0, ROWS_SHOWN) : [];
  }, [data, mounted]);
  if (data !== null && rows.length === 0) return null;
  return (
    <Section className="" title="Próximos lanzamientos" sub="Con fecha dada por la tienda." more={{ href: '/novedades', text: 'Ver todos' }}>
      {data === null ? <RowSkeletons count={ROWS_SHOWN} /> : <ul className="rows" role="list">{rows.map((r) => <UpcomingRow key={r.key} r={r} buttons={false} />)}</ul>}
    </Section>
  );
}

/** Avisos de precio cumplidos (consulta las tiendas: nunca en el HTML guardado). */
function Alerts({ country }: { country: string }) {
  const { hits, clear } = useAlerts(country);
  return <AlertHits hits={hits} onDismiss={clear} />;
}

/** Contenido de la portada. Sirve también para el HTML guardado al desplegar (`Shell.tsx`). */
export function HomeBody() {
  const boot = useBoot();
  const [country] = useCountry();
  const { favorites } = useFavorites();
  const top = useTopDeals(country);
  const deals = useMemo(() => showcaseDeals(top.data ?? [], DEALS_SHOWN), [top.data]);
  const seal = updatedText(latestSeen(top.data), Date.now(), 'Ofertas revisadas');
  return (
    <>
      {!boot && <Alerts country={country} />}
      <div className="hero">
        <div>
          <h1 className="hero-h">Compara precios y caza el gratis de hoy</h1>
          <p className="hero-p">Busca un juego y mira su precio en Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo. Sin cuenta y sin anuncios.</p>
          <div className="only-db"><SearchBox large /></div>
          <div className="hero-a">
            <A className="btn btn-p btn-l" href="/gratis">Ver gratis de hoy</A>
            <button type="button" className="btn btn-s btn-l only-m" onClick={focusSearch}>Buscar mi juego</button>
          </div>
          <p className="hero-n">
            {seal && <span>{seal}. Al abrir un juego, miramos su precio en ese momento.<br /></span>}
            <A className="link" href="/instalar">Instalar la app (Android y iPhone)</A>
          </p>
          <ul className="stores only-db" role="list" aria-label="Tiendas que comparamos">
            {STORE_PAGE_IDS.map((id) => (
              <li key={id}><A className="chip" href={`/tienda/${id}`}><StoreMark store={id} size={20} />{STORE_NAMES[id]}</A></li>
            ))}
          </ul>
        </div>
        <FreeToday />
      </div>

      <Section title="Mejores ofertas" sub={`Juegos conocidos con -${TOP_MIN_PCT}\u00A0% o más: primero, los que más dinero ahorran.`} more={{ href: '/ofertas', text: 'Ver todas' }}>
        {top.failed ? (
          <div className="card">
            <Message icon="wifi-off" level={3} alert title="No hemos podido cargar las ofertas" text="Comprueba tu conexión e inténtalo de nuevo."><button type="button" className="btn btn-s" onClick={top.retry}>Reintentar</button></Message>
          </div>
        ) : top.data === null ? <TileSkeletons count={DEALS_SHOWN} />
          : deals.length === 0 ? <p className="muted">Ahora mismo no hay ofertas de este tamaño en tu país.</p>
            : <DealGrid deals={deals} />}
      </Section>

      <TopSellers country={country} />
      <SaleBand />
      <div className="sec two"><Prime /><Upcoming /></div>

      <section className="sec" aria-label="Favoritos y avisos">
        <A className="card band" href="/?fav=1">
          <span className="ib" style={{ background: 'var(--alt)' }}><Ico name="bookmark" /></span>
          <span className="grow">
            <span className="row-t">{favorites.length > 0 ? `Tus favoritos (${favorites.length})` : 'Guarda juegos y recibe avisos'}</span><br />
            <span className="sm muted">{favorites.length > 0 ? 'Mira su mejor precio de hoy y tus avisos de bajada.' : 'Marca un juego y fija un precio: te avisamos al abrir Gangazo. Sin cuenta.'}</span>
          </span>
          <Ico name="chevron-right" />
        </A>
      </section>
      <PopularGames />
    </>
  );
}

/** Portada: qué es Gangazo, el buscador, el gratis de hoy y las mejores ofertas. */
export const Home = () => <Page label="Inicio"><HomeBody /></Page>;
