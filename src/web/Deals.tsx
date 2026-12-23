import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import salesJson from '../../data/sales.json';
import { DEAL_SORTS, DEFAULT_DEAL_QUERY, dealQueryString, dealStoresCount, listDeals, MIN_DISCOUNTS, parseDealQuery, PRICE_CAPS, type DealQuery, type DealSort } from '../features/dealList';
import { countryByCode } from '../features/country';
import { latestSeen } from '../features/deals';
import { updatedText } from '../features/freshness';
import { parseSales, saleRange } from '../features/sales';
import { STORE_PAGE_IDS, STORE_PAGES } from '../features/storePages';
import { useCountry } from '../features/useStoredState';
import type { StoreId } from '../stores/types';
import { STORE_NAMES } from '../theme/stores';
import { useBoot } from './boot';
import { CalendarButton } from './CalendarButton';
import { Check, Chip, Select } from './controls';
import { FreeCard, FreeSkeleton } from './FreeCard';
import { useAllDeals, useFreeGames } from '../features/feeds';
import { Ico, StoreMark } from './icons';
import { A } from './links';
import { DealGrid } from './Tile';
import { Message, Page, pctText, Section, TileSkeletons } from './ui';
import { useFocused } from './useFocused';
import { useMounted } from './useMounted';

const PAGE = 24;
/**
 * Todas las ofertas vigentes con sus filtros, que viven en la dirección (`/ofertas?tienda=xbox&max=10`) para poder compartirlos.
 * `store`: solo las de una tienda (`/tienda/<id>`, `/rebajas`). `minimum`: descuento mínimo fijo de la página.
 */
function DealBrowser({ store, minimum, empty }: { store?: StoreId; minimum?: number; empty: ReactNode }) {
  const [country] = useCountry();
  const { data, failed, retry } = useAllDeals(country);
  const focused = useFocused();
  const boot = useBoot();
  const params = useLocalSearchParams<Record<string, string>>(); // los de ESTA pantalla: `location` aún puede ser la anterior
  const [query, setQuery] = useState<DealQuery>(() => (boot ? DEFAULT_DEAL_QUERY : parseDealQuery(params)));
  const [shown, setShown] = useState(PAGE);
  const q = useMemo<DealQuery>(() => ({ ...query, store: store ?? query.store, min: minimum ?? query.min }), [query, store, minimum]);
  const change = (next: Partial<DealQuery>) => { setQuery((old) => ({ ...old, ...next })); setShown(PAGE); };
  useEffect(() => {
    if (boot || !focused) return;
    const extra = dealQueryString({ ...query, min: minimum ? null : query.min }, !!store);
    window.history.replaceState(window.history.state, '', window.location.pathname + extra);
  }, [boot, query, focused, store, minimum]);

  const list = useMemo(() => (data ? listDeals(data, q) : []), [data, q]);
  const all = useMemo(() => (data ? listDeals(data, { ...DEFAULT_DEAL_QUERY, store: store ?? 'all', min: minimum ?? null }).length : 0), [data, store, minimum]);
  const stores = useMemo(() => (data ? dealStoresCount(data) : []), [data]);
  const symbol = countryByCode(country).currency === 'EUR' ? '€' : countryByCode(country).currency;
  const seal = updatedText(latestSeen(data), Date.now(), 'Última revisión');
  const dirty = (!store && q.store !== 'all') || q.max != null || (!minimum && q.min != null) || q.addOns;

  if (failed) {
    return <Message icon="wifi-off" alert title="No hemos podido cargar las ofertas" text="Comprueba tu conexión e inténtalo de nuevo."><button type="button" className="btn btn-p" onClick={retry}>Reintentar</button></Message>;
  }
  if (data !== null && all === 0) return <>{empty}</>;
  return (
    <>
      <div className="bar" role="group" aria-label="Ordenar y filtrar">
        <Select label="Ordenar por" value={q.sort} options={DEAL_SORTS.map((x) => ({ value: x.id, label: x.label }))} on={q.sort !== DEFAULT_DEAL_QUERY.sort} onChange={(v) => change({ sort: v as DealSort })} />
        <Select label="Precio máximo" value={String(q.max ?? '')} options={[{ value: '', label: 'Cualquier precio' }, ...PRICE_CAPS.map((n) => ({ value: String(n), label: `Hasta ${n}\u00A0${symbol}` }))]} on={q.max != null} onChange={(v) => change({ max: v ? Number(v) : null })} />
        {!minimum && <Select label="Descuento mínimo" value={String(q.min ?? '')} options={[{ value: '', label: 'Cualquier descuento' }, ...MIN_DISCOUNTS.map((n) => ({ value: String(n), label: `${pctText(n)} o más` }))]} on={q.min != null} onChange={(v) => change({ min: v ? Number(v) : null })} />}
        {!store && stores.length > 1 && (
          <>
            <span className="bar-sep" />
            <Chip on={q.store === 'all'} onClick={() => change({ store: 'all' })}>Todas</Chip>
            {stores.map((x) => <Chip key={x.store} on={q.store === x.store} onClick={() => change({ store: q.store === x.store ? 'all' : x.store })}><StoreMark store={x.store} size={18} />{STORE_NAMES[x.store]}</Chip>)}
          </>
        )}
      </div>
      <div className="filters">
        <p className="sm muted" role="status" style={{ flex: 1 }}>
          {data === null ? 'Cargando ofertas…' : `${list.length === all ? all : `${list.length} de ${all}`} ${all === 1 ? 'juego' : 'juegos'} en oferta`}{seal ? ` · ${seal}` : ''}
        </p>
        <Check checked={q.addOns} onChange={(addOns) => change({ addOns })}>Incluir packs y DLC</Check>
      </div>
      <h2 className="vh">Lista de ofertas</h2>
      {data === null ? <TileSkeletons count={12} /> : list.length === 0 ? (
        <Message icon="list-filter" level={3} title="Ninguna oferta pasa los filtros"><button type="button" className="btn btn-s" onClick={() => { setQuery({ ...DEFAULT_DEAL_QUERY, sort: q.sort }); setShown(PAGE); }}>Quitar los filtros</button></Message>
      ) : (
        <>
          <DealGrid deals={list.slice(0, shown)} eager={8} />
          <div className="acts-c">
            {shown < list.length
              ? <button type="button" className="btn btn-s btn-l" onClick={() => setShown((n) => n + PAGE)}>Ver {Math.min(PAGE, list.length - shown)} más<span className="muted" style={{ fontWeight: 500 }}> ({shown} de {list.length})</span></button>
              : dirty && <button type="button" className="btn btn-s" onClick={() => { setQuery({ ...DEFAULT_DEAL_QUERY, sort: q.sort }); setShown(PAGE); }}>Quitar los filtros</button>}
          </div>
        </>
      )}
    </>
  );
}

const OtherStores = ({ current }: { current?: StoreId }) => (
  <Section title={current ? 'Ofertas de otras tiendas' : 'Ofertas por tienda'}>
    <ul className="stores" role="list" style={{ marginTop: 0 }}>
      {STORE_PAGE_IDS.filter((id) => id !== current).map((id) => <li key={id}><A className="chip" href={`/tienda/${id}`}><StoreMark store={id} size={20} />{STORE_NAMES[id]}</A></li>)}
    </ul>
  </Section>
);

const HowWeCheck = () => <p className="sm muted" style={{ marginTop: 24 }}>El precio que vale es el de la tienda al comprar. <A className="link" href="/metodo">Cómo comprobamos los precios</A></p>;

export function DealsPage() {
  return (
    <Page label="Ofertas">
      <h1 className="h1">Ofertas de videojuegos</h1>
      <p className="lead">Juegos rebajados en Steam, GOG, Xbox, PlayStation y Nintendo. Una tarjeta por juego, con su mejor precio.</p>
      <DealBrowser empty={<Message icon="tag" title="Ahora mismo no hay ofertas en tu país" text="Vuelve a mirar en unas horas."><A className="btn btn-s" href="/gratis">Ver juegos gratis</A></Message>} />
      <HowWeCheck />
      <OtherStores />
    </Page>
  );
}

function EpicFree() {
  const { data, failed } = useFreeGames();
  const epic = data?.filter((g) => g.store === 'epic');
  if (failed || epic?.length === 0) return null;
  return (
    <Section title="Gratis hoy en Epic Games" more={{ href: '/gratis', text: 'Cómo canjear' }}>
      <div style={{ maxWidth: 520 }}>{epic ? epic.map((g, i) => <FreeCard key={g.key} game={g} compact={i > 0} />) : <FreeSkeleton />}</div>
    </Section>
  );
}

export function StorePage({ store }: { store: StoreId }) {
  const page = STORE_PAGES[store];
  const name = STORE_NAMES[store];
  if (!page) return null;
  return (
    <Page label={`Ofertas de ${name}`}>
      <nav className="crumbs" aria-label="Estás en"><A href="/ofertas">Ofertas</A><span aria-hidden="true">›</span><span aria-current="page">{name}</span></nav>
      <h1 className="h1" style={{ display: 'flex', alignItems: 'center', gap: 12 }}><StoreMark store={store} size={36} />Ofertas de {name}</h1>
      <p className="lead">{page.intro}</p>
      {store === 'epic' && <EpicFree />}
      <DealBrowser store={store} empty={
        store === 'epic'
          ? <p className="note" style={{ marginTop: 32 }}>Las ofertas de Epic Games no entran en esta lista: su tienda no permite revisarlas de forma automática. En la ficha de cada juego sí consultamos su precio en el momento.</p>
          : <Message icon="tag" title={`Ahora mismo no tenemos ofertas de ${name}`} text="Busca un juego para comparar su precio en todas las tiendas."><A className="btn btn-s" href="/ofertas">Ver todas las ofertas</A></Message>
      } />
      <p className="sm muted" style={{ marginTop: 24, maxWidth: 640 }}>{page.note}</p>
      <OtherStores current={store} />
    </Page>
  );
}

/** Calendario oficial de Steam. La cuenta atrás depende del día: solo sale con la página ya viva, nunca en el HTML guardado. */
function SaleCalendar() {
  const mounted = useMounted();
  const events = useMemo(() => (mounted ? parseSales(salesJson, Date.now()) : []), [mounted]);
  if (events.length === 0) return null;
  return (
    <ul className="rows" role="list" style={{ marginTop: 20 }}>
      {events.map((e) => (
        <li key={e.title} className="row">
          <Ico name="calendar-days" />
          <div className="grow"><h2 className="row-t">{e.title}</h2><p className="xs muted">{saleRange(e)}</p></div>
          <span className={e.active ? 'pill' : 'pill pill-q'}>{e.status}</span>
          {!e.active && <CalendarButton event={{ id: `rebaja-${e.from}`, title: `Empieza: ${e.title}`, start: e.from, allDay: true, url: e.url }} text="Avisarme" label={`Añadir al calendario: ${e.title}`} />}
        </li>
      ))}
    </ul>
  );
}

const SALE_MIN = 50;

export function SalesPage() {
  return (
    <Page label="Rebajas de Steam">
      <h1 className="h1">Rebajas de Steam</h1>
      <p className="lead">Las fechas oficiales de Steam y sus ofertas de ahora con {pctText(SALE_MIN)} o más.</p>
      <SaleCalendar />
      <h2 className="h2" style={{ marginTop: 40 }}>Ofertas de Steam con {pctText(SALE_MIN)} o más</h2>
      <DealBrowser store="steam" minimum={SALE_MIN} empty={<Message icon="tag" level={3} title="Ahora mismo no hay ofertas de Steam de ese tamaño" text="Las verás aquí cuando aparezcan."><A className="btn btn-s" href="/ofertas">Ver todas las ofertas</A></Message>} />
      <HowWeCheck />
    </Page>
  );
}
