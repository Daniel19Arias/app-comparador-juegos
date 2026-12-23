import { useEffect, useRef, useState } from 'react';
import Head from 'expo-router/head';
import { CountryPrices } from './CountryPrices';
import { useOtherVersions } from '../components/DealVersions';
import { PriceChart } from '../components/PriceChart';
import { WebPlayer } from '../components/TrailerSection';
import { instantGamingSearchUrl } from '../features/affiliate';
import { coverForKey } from '../features/shareCover';
import { missingStoresText } from '../features/failures';
import { discountPercent } from '../features/filters';
import { shortDate } from '../features/freshness';
import { gapToNext } from '../features/gap';
import { gameJsonLd } from '../features/jsonLd';
import { formatMoney } from '../features/money';
import { relatedGames } from '../features/related';
import { gameTitleTag } from '../features/seo';
import { gameUrl } from '../features/share';
import { gameShareParts } from '../features/shareLinks';
import { bestOffers, bestStoresText } from '../features/ties';
import type { Trailer } from '../features/trailer';
import { useGameDetail, type GameDetail } from '../features/useGameDetail';
import { useAlerts, useFavorites, useOwned } from '../features/useStoredState';
import { madridClock } from '../lib/tz';
import { offerPlatforms } from '../services/grouping';
import { track } from '../services/track';
import { fetchTrailer } from '../services/trailer';
import type { Offer } from '../stores/types';
import { STORE_KIND, STORE_KIND_LABEL, STORE_NAMES } from '../theme/stores';
import { AlertBox } from './AlertBox';
import { ShareButtons } from './FreeCard';
import { Ico, StoreMark } from './icons';
import { A, gameHref, Out, searchHref } from './links';
import { ResultRow } from './Results';
import { TrackGame } from './TrackGame';
import { Cover, Message, Page, pctText, Was } from './ui';
import { useFocused } from './useFocused';

const offPct = (o: Offer): number | null => (o.price != null && o.regularPrice != null && o.regularPrice > o.price ? Math.round((1 - o.price / o.regularPrice) * 100) || null : null);

/** Una tienda y su precio: toda la fila lleva a la tienda. */
function OfferRow({ offer, best = false, variant = false }: { offer: Offer; best?: boolean; variant?: boolean }) {
  const store = STORE_NAMES[offer.store];
  const pct = offPct(offer);
  const platforms = offerPlatforms(offer.gameTitle);
  const kind = [best ? 'Mejor precio' : null, STORE_KIND_LABEL[STORE_KIND[offer.store]], platforms ? `para ${platforms}` : variant ? 'otra versión' : null].filter(Boolean).join(' · ');
  return (
    <li className={best ? 'offer best' : 'offer'}>
      <StoreMark store={offer.store} size={36} />
      <div className="grow">
        <h3 className="row-t"><Out className="stretch" href={offer.url}><span className="vh">Ver en </span>{store}</Out></h3>
        <p className="xs muted">{kind}</p>
      </div>
      <div className="end">
        <p className="price">{offer.price == null ? 'Sin precio' : offer.price === 0 ? 'Gratis' : formatMoney(offer.price, offer.currency)}</p>
        {pct != null && <p className="xs"><Was>{formatMoney(offer.regularPrice as number, offer.currency)}</Was> <span className="b">{pctText(pct)}</span></p>}
      </div>
      <Ico name="arrow-up-right" size={18} />
    </li>
  );
}

function Stores({ d }: { d: GameDetail }) {
  const game = d.game!;
  const n = new Set(game.offers.map((o) => o.store)).size;
  const tied = bestOffers(game.offers, game.best);
  const missing = missingStoresText(d.failed);
  return (
    <section className="box" aria-labelledby="tiendas">
      <h2 className="h2" id="tiendas">Dónde comprarlo · {n} {n === 1 ? 'tienda' : 'tiendas'}</h2>
      <ul role="list">
        {game.offers.map((o) => <OfferRow key={`${o.store}${o.storeGameId}`} offer={o} best={o === game.best || tied.includes(o)} />)}
        {game.variants?.map((o) => <OfferRow key={`v${o.store}${o.storeGameId}`} offer={o} variant />)}
      </ul>
      <div role="status">
        {missing && <p className="note" style={{ marginTop: 12 }}>{missing} <button type="button" className="link" disabled={d.refreshing} onClick={d.retry}>{d.refreshing ? 'Consultando…' : 'Reintentar'}</button></p>}
      </div>
      <p className="xs muted" style={{ marginTop: 12 }}>
        {d.partial ? 'Faltan tiendas por contestar… ' : d.refreshing ? 'Consultando las tiendas… ' : d.checkedAt != null ? `Precios consultados a las ${madridClock(d.checkedAt)}. ` : ''}Al comprar, manda el precio de la tienda. <A className="link" href="/metodo">Cómo los comprobamos</A>
      </p>
    </section>
  );
}

function InstantGaming({ title }: { title: string }) {
  return (
    <section className="box offer" aria-label="Instant Gaming">
      <div className="grow">
        <p className="row-t"><Out className="stretch" sponsored href={instantGamingSearchUrl(title)}>Buscar en Instant Gaming<span className="vh"> {title}</span></Out></p>
        <p className="xs muted">Reventa de claves. Enlace de afiliado: si compras allí, puede darnos una comisión sin coste para ti. No mostramos sus precios.</p>
      </div>
      <Ico name="arrow-up-right" size={18} />
    </section>
  );
}

const TONES = { buy: 'circle-check', ok: 'thumbs-up', wait: 'hourglass', unknown: 'circle-help' } as const;

function History({ d }: { d: GameDetail }) {
  const { stats, currency, series, verdict } = d;
  return (
    <section className="box" aria-labelledby="historial">
      <h2 className="h2" id="historial">¿Compro o espero?</h2>
      {verdict && (
        <div className="verdict">
          <Ico name={TONES[verdict.tone]} size={24} />
          <div><p className="b">{verdict.title}</p><p className="sm muted">{verdict.text}</p></div>
        </div>
      )}
      {d.history === 'loading' ? <div className="sk" style={{ height: 200, marginTop: 16 }} aria-hidden="true" />
        : d.history === 'error' ? <p className="sm muted" style={{ marginTop: 12 }}>No hemos podido cargar el historial de este juego. Vuelve a abrir la página en un momento.</p>
          : stats && currency ? (
            <>
              <div style={{ marginTop: 16 }}><PriceChart series={series} currency={currency} checkedNow={d.checkedNow} /></div>
              <p className="sm muted" style={{ marginTop: 12 }}>
                Seguimos su precio desde el {shortDate(series[0].at)}. Mínimo registrado: {formatMoney(stats.lowest, currency)} ({shortDate(stats.lowestAt)}). Máximo: {formatMoney(stats.highest, currency)}.
                {d.drops != null && ` Ha bajado ${d.drops} ${d.drops === 1 ? 'vez' : 'veces'}.`}
                {d.typical != null && ` Cuando baja, suele quedar en ${formatMoney(d.typical, currency)}.`}
              </p>
              {d.perStore.length > 1 && (
                <details className="more-d">
                  <summary>Historial por tienda<Ico name="chevron-down" size={18} /></summary>
                  <table className="tbl">
                    <thead><tr><th scope="col">Tienda</th><th scope="col">Ahora</th><th scope="col">Mínimo</th><th scope="col">Bajadas</th></tr></thead>
                    <tbody>{d.perStore.map((h) => <tr key={h.store}><th scope="row">{STORE_NAMES[h.store]}</th><td>{formatMoney(h.current, currency)}</td><td>{formatMoney(h.lowest, currency)}</td><td>{h.drops}</td></tr>)}</tbody>
                  </table>
                </details>
              )}
            </>
          ) : <TrackGame gameKey={d.game!.key} title={d.game!.title} />}
    </section>
  );
}

function TrailerBox({ appId, title }: { appId: string | null; title: string }) {
  const [trailer, setTrailer] = useState<Trailer | null>(null);
  useEffect(() => {
    setTrailer(null);
    if (!appId) return;
    const ctrl = new AbortController();
    void fetchTrailer(appId, ctrl.signal).then((t) => { if (!ctrl.signal.aborted) setTrailer(t); });
    return () => ctrl.abort();
  }, [appId]);
  if (!trailer || !appId) return null;
  return (
    <section className="box" aria-labelledby="trailer">
      <h2 className="h2" id="trailer">Tráiler</h2>
      <WebPlayer trailer={trailer} title={title} steamUrl={`https://store.steampowered.com/app/${appId}`} />
    </section>
  );
}

function ShareRow({ d }: { d: GameDetail }) {
  const game = d.game!;
  const best = game.best;
  const [msg, setMsg] = useState('');
  const part = gameShareParts(game.title, best?.price != null ? formatMoney(best.price, best.currency) : null, best?.store ?? null, game.key);
  const copy = async () => {
    track('share_game');
    try {
      await navigator.clipboard.writeText(gameUrl(game.key, window.location.origin));
      setMsg('Enlace copiado.');
    } catch { setMsg('Copia la dirección de la barra del navegador.'); }
  };
  return (
    <>
      <span className="sm muted">Compartir:</span>
      <ShareButtons part={part} what={game.title} small />
      <button type="button" className="btn btn-s btn-m" aria-label={`Copiar el enlace de ${game.title}`} onClick={copy}><Ico name="share" size={16} />Copiar enlace</button>
      <span className="xs muted" role="status">{msg}</span>
    </>
  );
}

function Related({ gameKey }: { gameKey: string }) {
  const games = relatedGames(gameKey, 8);
  return (
    <section className="sec" aria-labelledby="mas-juegos">
      <h2 className="h2" id="mas-juegos">Más juegos que comparamos</h2>
      <ul className="stores" role="list" style={{ marginTop: 12 }}>{games.map((g) => <li key={g.key}><A className="chip" href={gameHref(g.key)}>{g.title}</A></li>)}</ul>
    </section>
  );
}

/** Huecos con la forma de la ficha. La portada, si la sabemos, sale ya: va en el HTML guardado y no espera a las tiendas. */
export function GameSkeleton({ gameKey }: { gameKey: string }) {
  const cover = coverForKey(gameKey);
  return (
    <div aria-hidden="true">
      <div className="card g-top"><div className="cover sk">{cover && <img className="sk-i" src={cover} alt="" fetchPriority="high" />}</div><div className="g-info"><div className="sk" style={{ width: '45%', height: 16 }} /><div className="sk" style={{ width: '40%', height: 44, marginTop: 14 }} /><div className="sk" style={{ height: 52, marginTop: 16, borderRadius: 999, maxWidth: 320 }} /></div></div>
      <div className="g-cols"><div className="box"><div className="sk" style={{ width: '50%', height: 24 }} />{[0, 1, 2, 3].map((i) => <div key={i} className="sk" style={{ height: 56, marginTop: 14 }} />)}</div><div className="box"><div className="sk" style={{ height: 220 }} /></div></div>
    </div>
  );
}

/** Ficha de un juego: mejor precio, tiendas, historial, aviso y todo lo demás. */
export function GamePage({ gameKey }: { gameKey: string }) {
  const d = useGameDetail(gameKey);
  const favs = useFavorites();
  const owned = useOwned();
  const alerts = useAlerts(d.country);
  const focused = useFocused();
  const versions = useOtherVersions(d.game?.title, d.country, d.game?.offers ?? []);
  const cta = useRef<HTMLAnchorElement>(null);
  const [ctaGone, setCtaGone] = useState(false);
  const { game, state, name } = d;
  const ready = state === 'ready' && game;

  // Con el botón principal fuera de la vista, en el móvil sale abajo una barra con el precio y el mismo botón.
  useEffect(() => {
    const el = cta.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setCtaGone(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [ready]);

  const best = game?.best ?? null;
  const priced = !!best && best.price != null;
  const pct = game ? discountPercent(game) : null;
  const gap = game ? gapToNext(game) : null;
  const store = best ? STORE_NAMES[best.store] : '';
  const priceText = priced ? (best.price === 0 ? 'Gratis' : formatMoney(best.price as number, best.currency)) : null;
  const buy = best && <>{best.price === 0 ? 'Conseguir' : 'Comprar'} en {store}</>;
  const jsonLd = ready ? gameJsonLd(game) : null;

  return (
    <Page label={name} title={gameTitleTag(name, priceText)}>
      {focused && jsonLd && <Head><script type="application/ld+json">{jsonLd}</script></Head>}
      <nav className="crumbs" aria-label="Estás en"><A href="/">Inicio</A><span aria-hidden="true">›</span><A href="/juegos">Todos los juegos</A><span aria-hidden="true">›</span><span aria-current="page">{name}</span></nav>

      {state === 'loading' && <><h1 className="h1" style={{ marginBottom: 16 }}>{name}</h1><p className="vh" role="status">Consultando las tiendas…</p><GameSkeleton gameKey={gameKey} /></>}

      {ready && (
        <>
          <div className="card g-top">
            <Cover uri={coverForKey(gameKey) ?? game.imageUrl} title={game.title} size="lg" eager />
            <div className="g-info">
              <h1 className="h1">{game.title}</h1>
              {priced ? (
                <>
                  <p className="sm muted" style={{ marginTop: 8 }}>{d.partial ? 'De momento, el mejor precio está en' : 'Mejor precio en'} {bestStoresText(game)}{bestOffers(game.offers, best).length === 1 && ` · ${STORE_KIND_LABEL[STORE_KIND[best.store]].toLowerCase()}`}</p>
                  <p className="g-price"><span className="price">{priceText}</span>{pct != null && <><Was>{formatMoney(best.regularPrice as number, best.currency)}</Was><span className="tag">{pctText(pct)}</span></>}</p>
                  {gap && <p className="sm muted">{formatMoney(gap.amount, gap.currency)} menos que en {STORE_NAMES[gap.store as keyof typeof STORE_NAMES]}</p>}
                  {d.historicLow && <p style={{ marginTop: 8 }}><span className="pill"><Ico name="trending-down" size={16} />Mínimo registrado</span></p>}
                </>
              ) : <p className="lead">Ninguna tienda da su precio ahora mismo.</p>}
              {best && <Out ref={cta} className="btn btn-p btn-l g-buy" href={best.url}>{buy}</Out>}
              <div className="g-acts">
                <button type="button" className="btn btn-s btn-m" aria-pressed={favs.has(game.key)} aria-label={`Guardar ${game.title} en favoritos`} onClick={() => favs.toggleGame(game)}><Ico name="bookmark" size={16} />{favs.has(game.key) ? 'En favoritos' : 'Guardar'}</button>
                <button
                  type="button"
                  className="btn btn-s btn-m"
                  aria-pressed={owned.isOwned(game.key)}
                  onClick={() => {
                    if (!owned.isOwned(game.key) && alerts.get(game.key)) alerts.clear(game.key); // al tenerlo, su aviso ya no hace falta
                    owned.toggle(game.key);
                  }}
                ><Ico name="check" size={16} />Ya lo tengo</button>
              </div>
            </div>
          </div>

          <div className="g-cols">
            <div className="stack">
              <Stores d={d} />
              <InstantGaming title={game.title} />
              <History d={d} />
              <TrailerBox appId={game.offers.find((o) => o.store === 'steam')?.storeGameId ?? null} title={game.title} />
              <section className="box faq" aria-labelledby="dudas">
                <h2 className="h2" id="dudas">Preguntas frecuentes</h2>
                {d.faq.map((f) => <details key={f.q}><summary>{f.q}<Ico name="chevron-down" size={18} /></summary><p>{f.a}</p></details>)}
              </section>
            </div>
            <div className="stack">
              {!owned.isOwned(game.key) && <AlertBox game={game} current={alerts.get(game.key)} onSet={alerts.set} onClear={() => alerts.clear(game.key)} />}
              {versions.length > 0 && (
                <section className="box" aria-labelledby="versiones">
                  <h2 className="h2" id="versiones">Otras versiones en oferta</h2>
                  <p className="xs muted">El mismo juego en otra plataforma o edición. Revisa qué incluye antes de comprar.</p>
                  <ul role="list">
                    {versions.map((v) => (
                      <li key={v.key} className="offer">
                        <StoreMark store={v.store} size={28} />
                        <div className="grow"><p className="sm b"><Out className="stretch" href={v.url}>{v.title}</Out></p><p className="xs muted">{STORE_NAMES[v.store]}</p></div>
                        <div className="end"><p className="b num">{formatMoney(v.price, v.currency)}</p><p className="xs">{pctText(v.discountPct)}</p></div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <CountryPrices game={game} />
              <section className="box" aria-label="Compartir"><div className="g-acts" style={{ marginTop: 0, alignItems: 'center' }}><ShareRow d={d} /></div></section>
            </div>
          </div>
        </>
      )}

      {(state === 'similar' || state === 'missing' || state === 'error') && (
        <>
          <h1 className="h1">{name}</h1>
          {state === 'similar' && (
            <>
              <p className="lead">Ninguna tienda lo tiene con ese nombre exacto. ¿Es alguno de estos?</p>
              <ul className="rows" role="list" style={{ marginTop: 16 }}>{d.similar.map((g) => <ResultRow key={g.key} game={g} owned={owned.isOwned(g.key)} favorite={favs.has(g.key)} onFavorite={() => favs.toggleGame(g)} />)}</ul>
            </>
          )}
          {state === 'missing' && <Message icon="search" title="No lo encontramos en las tiendas que consultamos" text="Prueba a buscarlo en inglés o sin la edición."><A className="btn btn-p" href={searchHref(name)}>Buscar «{name}»</A><A className="btn btn-s" href="/ofertas">Ver ofertas</A></Message>}
          {state === 'error' && <Message icon="wifi-off" alert title="Las tiendas no han respondido" text="No hemos podido consultar sus precios. Comprueba tu conexión e inténtalo de nuevo."><button type="button" className="btn btn-p" onClick={d.retry}>Reintentar</button><A className="btn btn-s" href="/">Ir al inicio</A></Message>}
        </>
      )}
      <Related gameKey={gameKey} />
      {ready && priced && ctaGone && (
        <div className="buybar">
          <span className="grow"><span className="price">{priceText}</span> <span className="xs muted">en {store}</span></span>
          <Out className="btn btn-p btn-m" href={best.url}>{buy}</Out>
        </div>
      )}
    </Page>
  );
}
