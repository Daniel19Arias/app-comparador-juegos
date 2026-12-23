import { useMemo, useState } from 'react';
import upcomingJson from '../../data/upcoming.json';
import { useAppearance } from '../features/appearance';
import { matchesTopics, topicWords } from '../features/appearanceCore';
import { pickFeatured, reasonText } from '../features/featured';
import { formatMoney } from '../features/money';
import { dedupeNew, mergeUpcoming, parseUpcomingList, releaseStatus, type Release } from '../features/releases';
import { releaseCountdown } from '../features/sales';
import { useProfile } from '../features/useStoredState';
import { normalizeTitle } from '../services/grouping';
import { STORE_NAMES } from '../theme/stores';
import { useReleases } from '../features/feeds';
import { A, gameHref, Out } from './links';
import { Tile } from './Tile';
import { Cover, Message, Page, RowSkeletons, Section, TileSkeletons } from './ui';
import { useMounted } from './useMounted';

export const MANUAL_RELEASES = parseUpcomingList(upcomingJson);
const EMPTY = { favorites: [], alerts: [], searches: [] };
/** Cuántos se ven de entrada: la página no debe ser una lista sin fin. */
const UPCOMING_SHOWN = 10;
const RECENT_SHOWN = 12;
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Hoja de calendario con el día de salida (las fechas de lanzamiento son días, sin hora ni zona). */
export function DateBox({ date }: { date: string | null }) {
  if (!date) return <span className="day" aria-hidden="true"><b>?</b>sin fecha</span>;
  return <span className="day" aria-hidden="true"><b>{Number(date.slice(8, 10))}</b>{MONTHS[Number(date.slice(5, 7)) - 1]}</span>;
}

/** Dónde se puede ver o reservar: las tiendas de la lista manual o la de la oferta. */
function StoreLinks({ r, large = false }: { r: Release; large?: boolean }) {
  const links = r.links?.length ? r.links : r.url && r.store ? [{ label: STORE_NAMES[r.store], url: r.url }] : [];
  if (links.length === 0) return null;
  return <>{links.map((l) => <Out key={l.url} className={`btn ${large ? 'btn-p' : 'btn-s btn-m'}`} href={l.url}>Ver en {l.label}<span className="vh">: {r.title}</span></Out>)}</>;
}

/** Fila de un lanzamiento con su fecha. */
export function UpcomingRow({ r, buttons = true }: { r: Release; buttons?: boolean }) {
  return (
    <li className="row">
      <DateBox date={r.releaseDate} />
      <div className="grow">
        <h3 className="row-t clamp2">{r.title}</h3>
        <p className="xs muted">{[releaseStatus(r), r.store ? STORE_NAMES[r.store] : r.platforms.join(', ')].filter(Boolean).join(' · ')}</p>
      </div>
      {buttons && <div className="end only-db"><div className="g-acts" style={{ marginTop: 0 }}><StoreLinks r={r} /></div></div>}
      {!buttons && (r.url || r.links?.[0]) && <Out className="link sm" href={r.url ?? r.links![0].url}>Ver<span className="vh"> {r.title}</span></Out>}
      {buttons && (r.url || r.links?.[0]) && <Out className="link sm only-mb" href={r.url ?? r.links![0].url}>Ver<span className="vh"> {r.title}</span></Out>}
    </li>
  );
}

/** Novedades: un destacado, lo que viene y lo que acaba de salir. */
export function NewsPage() {
  const { data, failed, retry } = useReleases();
  const profile = useProfile();
  const { topics, words } = useAppearance();
  const mounted = useMounted();
  const wanted = useMemo(() => topicWords({ topics, words }), [topics, words]);
  const { featured, upcoming, recent } = useMemo(() => {
    if (!mounted) return { featured: null, upcoming: [], recent: [] };
    const keep = (r: Release) => matchesTopics([r.title, ...(r.aliases ?? [])], wanted);
    const next = mergeUpcoming(MANUAL_RELEASES, data ?? []).filter(keep);
    const out = dedupeNew(data ?? [], MANUAL_RELEASES).filter(keep);
    const top = pickFeatured([...next, ...out], profile ?? EMPTY);
    const rest = (r: Release) => r.key !== top?.release.key;
    return { featured: top, upcoming: next.filter(rest), recent: out.filter(rest) };
  }, [mounted, data, wanted, profile]);
  const loading = data === null && !failed;
  const filtered = wanted.length > 0;
  const [allNext, setAllNext] = useState(false);
  const [allOut, setAllOut] = useState(false);
  const f = featured?.release;
  const left = f ? releaseCountdown(f.releaseDate, f.confirmed) : null;
  return (
    <Page label="Novedades">
      <h1 className="h1">Novedades</h1>
      <p className="lead">Próximos lanzamientos con su fecha y juegos que acaban de salir. Si una fecha no está confirmada, lo decimos.</p>
      {filtered && <p className="note" style={{ marginTop: 16 }}>Solo ves los géneros que elegiste. <A className="link" href="/ajustes">Cambiarlos en Ajustes</A></p>}
      {f && (
        <article className="card g-top" style={{ marginTop: 24 }} aria-label={`Destacado: ${f.title}`}>
          <Cover uri={f.imageUrl} title={f.title} size="lg" eager />
          <div className="g-info">
            <p className="sm b muted">{reasonText(featured!, profile ?? EMPTY)}</p>
            <h2 className="h1">{f.title}</h2>
            <p className="lead">{[releaseStatus(f), left].filter(Boolean).join(' · ')}</p>
            {f.note && <p className="sm muted" style={{ marginTop: 4 }}>{f.note}</p>}
            <div className="g-acts" style={{ marginTop: 16 }}><StoreLinks r={f} large /></div>
          </div>
        </article>
      )}
      {failed && <Message icon="wifi-off" alert title="No hemos podido cargar los lanzamientos de las tiendas" text="Comprueba tu conexión e inténtalo de nuevo."><button type="button" className="btn btn-p" onClick={retry}>Reintentar</button></Message>}
      {(loading || upcoming.length > 0) && (
        <Section title="Próximos lanzamientos">
          {loading ? <RowSkeletons count={6} /> : <ul className="rows" role="list">{(allNext ? upcoming : upcoming.slice(0, UPCOMING_SHOWN)).map((r) => <UpcomingRow key={r.key} r={r} />)}</ul>}
          {!loading && !allNext && upcoming.length > UPCOMING_SHOWN && <div className="acts-l"><button type="button" className="btn btn-s" onClick={() => setAllNext(true)}>Ver los {upcoming.length} lanzamientos</button></div>}
        </Section>
      )}
      {(loading || recent.length > 0) && (
        <Section title="Recién salidos" sub="Pulsa un juego para comparar su precio.">
          {loading ? <TileSkeletons count={8} /> : (
            <ul className="tiles" role="list">
              {(allOut ? recent : recent.slice(0, RECENT_SHOWN)).map((r) => (
                <Tile key={r.key} href={gameHref(normalizeTitle(r.title))} title={r.title} uri={r.imageUrl} meta={[releaseStatus(r), r.store ? STORE_NAMES[r.store] : null].filter(Boolean).join(' · ')} price={r.price != null && r.currency ? formatMoney(r.price, r.currency) : null} pct={r.discountPct && r.discountPct > 0 ? r.discountPct : null} />
              ))}
            </ul>
          )}
          {!loading && !allOut && recent.length > RECENT_SHOWN && <div className="acts-l"><button type="button" className="btn btn-s" onClick={() => setAllOut(true)}>Ver los {recent.length} juegos</button></div>}
        </Section>
      )}
      {!loading && !failed && upcoming.length === 0 && recent.length === 0 && !f && (
        <Message icon="calendar-days" title={filtered ? 'Nada de tus géneros ahora mismo' : 'Ahora mismo no hay lanzamientos que mostrar'} text={filtered ? 'Prueba con más géneros en Ajustes.' : 'Vuelve a mirar en unas horas.'}>{filtered && <A className="btn btn-s" href="/ajustes">Ir a Ajustes</A>}</Message>
      )}
    </Page>
  );
}
