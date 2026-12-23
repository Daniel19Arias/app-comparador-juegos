import { useEffect } from 'react';
import { DEFAULT_FILTERS, discountPercent, inPlatform, SORT_LABELS, toggleStore, type SortMode } from '../features/filters';
import { missingStoresText } from '../features/failures';
import { formatMoney } from '../features/money';
import { POPULAR } from '../features/suggest';
import { MIN_QUERY, useGameSearch } from '../features/useGameSearch';
import { useCountry, useFavorites, useOnline, useOwned, useRecentSearches } from '../features/useStoredState';
import type { GameResult } from '../services/grouping';
import { STORE_NAMES } from '../theme/stores';
import { Chip, FavButton, Select } from './controls';
import { StoreMark } from './icons';
import { A, gameHref, searchHref } from './links';
import { useLendSearch } from './searchBridge';
import { Cover, Message, Page, pctText, RowSkeletons, Was } from './ui';
import { useFocused } from './useFocused';

const SORTS = (Object.keys(SORT_LABELS) as SortMode[]).map((value) => ({ value, label: SORT_LABELS[value] }));

/** Un juego encontrado: mejor precio, su tienda y lo que cuesta en las demás. */
export function ResultRow({ game, low = false, owned = false, favorite, onFavorite, eager = false }: { game: GameResult; low?: boolean; owned?: boolean; favorite: boolean; onFavorite: () => void; eager?: boolean }) {
  const best = game.best;
  const pct = discountPercent(game);
  const others = game.offers.filter((o) => o !== best && o.price != null);
  return (
    <li className="row res">
      <Cover className="thumb" uri={game.imageUrl} title={game.title} size="sm" eager={eager} />
      <div className="grow">
        <h2 className="row-t clamp2"><A className="stretch" href={gameHref(game.key)}>{game.title}</A></h2>
        {(owned || low) && <p className="xs b">{[owned && 'Ya lo tienes', low && 'En su mínimo registrado'].filter(Boolean).join(' · ')}</p>}
        {others.length > 0 && (
          <p className="offers-l">
            <span className="vh">Otras tiendas: </span>
            {others.map((o) => <span key={`${o.store}${o.storeGameId}`}>{STORE_NAMES[o.store]} <b>{formatMoney(o.price as number, o.currency)}</b></span>)}
          </p>
        )}
      </div>
      <div className="end">
        {best && best.price != null ? (
          <>
            <p className="tile-p" style={{ paddingTop: 0 }}><span className="price">{best.price === 0 ? 'Gratis' : formatMoney(best.price, best.currency)}</span>{pct != null && <span className="tag">{pctText(pct)}</span>}</p>
            <p className="xs muted">{STORE_NAMES[best.store]}{pct != null && best.regularPrice != null && <> · <Was>{formatMoney(best.regularPrice, best.currency)}</Was></>}</p>
          </>
        ) : <p className="xs muted">Sin precio ahora</p>}
      </div>
      <FavButton on={favorite} title={game.title} onToggle={onFavorite} />
    </li>
  );
}

/** Resultados de una búsqueda (`/?q=…`). El buscador es el de la cabecera: lo que se teclea ahí busca aquí en directo. */
export function Results({ query }: { query: string }) {
  const [country] = useCountry();
  const { record } = useRecentSearches();
  const s = useGameSearch(country, record);
  const favs = useFavorites();
  const owned = useOwned();
  const online = useOnline();
  const focused = useFocused();
  const text = s.q.trim();

  // Lo que llega en la dirección se busca al momento, sin esperar a que se deje de teclear.
  const { searchNow } = s;
  const start = query.trim();
  useEffect(() => { searchNow(start); }, [start]); // eslint-disable-line react-hooks/exhaustive-deps

  // La dirección sigue a lo escrito (se puede compartir y recargar) sin llenar el historial.
  useEffect(() => {
    if (focused && text.length >= MIN_QUERY) window.history.replaceState(window.history.state, '', searchHref(text));
  }, [focused, text]);

  useLendSearch({ text: s.q, setText: s.setQ, submit: (value) => (value === text ? s.rerun() : s.searchNow(value)) }, focused);

  const { filters, setFilters, games, visible, stores } = s;
  const searching = s.loading || (!s.result && !s.error && text.length >= MIN_QUERY);
  const count = visible.length;
  const total = games.length;
  const found = count === total ? `${total} ${total === 1 ? 'juego' : 'juegos'}` : `${count} de ${total} juegos`;
  const status = searching ? (s.gotPartial ? `${found}. Buscando en más tiendas…` : 'Buscando en las tiendas…') : s.result ? found : '';
  const missing = s.result && !searching ? missingStoresText(s.result.failed) : null;
  const hasPc = stores.some((x) => inPlatform(x, 'pc'));
  const hasConsole = stores.some((x) => inPlatform(x, 'console'));
  const popular = <>{POPULAR.slice(0, 5).map((t) => <A key={t} className="chip" href={searchHref(t)}>{t}</A>)}</>;

  return (
    <Page label="Resultados de la búsqueda" title={text ? `${text}: precios en 6 tiendas | Gangazo` : 'Buscar un juego | Gangazo'}>
      <h1 className="h1">{text.length >= MIN_QUERY ? `Resultados para «${text}»` : 'Busca un juego'}</h1>
      <p className="lead" role="status">{text.length >= MIN_QUERY ? status : 'Escribe al menos dos letras en el buscador.'}</p>

      {s.result?.searched && total > 0 && <p className="sm muted">Te enseñamos los resultados de «{s.result.searched}».</p>}
      {!online && <p className="note" role="alert" style={{ marginTop: 16 }}>Sin conexión. Cuando vuelva, repite la búsqueda.</p>}

      {total > 0 && (
        <div className="bar" role="group" aria-label="Ordenar y filtrar" style={{ marginBottom: 12 }}>
          <Select label="Ordenar por" value={filters.sort} options={SORTS} on={filters.sort !== DEFAULT_FILTERS.sort} onChange={(v) => setFilters({ ...filters, sort: v as SortMode })} />
          {hasPc && hasConsole && (
            <>
              <span className="bar-sep" />
              <Chip on={filters.platform === 'pc'} onClick={() => setFilters({ ...filters, platform: filters.platform === 'pc' ? 'all' : 'pc' })}>PC</Chip>
              <Chip on={filters.platform === 'console'} onClick={() => setFilters({ ...filters, platform: filters.platform === 'console' ? 'all' : 'console' })}>Consola</Chip>
            </>
          )}
          {stores.length > 1 && <span className="bar-sep" />}
          {stores.length > 1 && stores.map((id) => (
            <Chip key={id} on={filters.stores.includes(id)} onClick={() => setFilters({ ...filters, stores: toggleStore(filters.stores, id) })}><StoreMark store={id} size={18} />{STORE_NAMES[id]}</Chip>
          ))}
          <span className="bar-sep" />
          <Chip on={filters.hideExtras} onClick={() => setFilters({ ...filters, hideExtras: !filters.hideExtras })}>Ocultar DLC y bandas sonoras</Chip>
        </div>
      )}

      {missing && total > 0 && (
        <p className="note" style={{ marginBottom: 12 }}>{missing} <button type="button" className="link" onClick={s.rerun}>Reintentar</button></p>
      )}

      {count > 0 && (
        <ul className="rows" role="list">
          {visible.map((g, i) => (
            <ResultRow key={g.key} game={g} low={s.lows.has(g.key)} owned={owned.isOwned(g.key)} favorite={favs.has(g.key)} onFavorite={() => favs.toggleGame(g)} eager={i < 4} />
          ))}
        </ul>
      )}
      {searching && total === 0 && <div style={{ marginTop: 16 }}><RowSkeletons count={5} /></div>}

      {!searching && total > 0 && count === 0 && (
        <Message icon="list-filter" title="Ningún juego pasa los filtros"><button type="button" className="btn btn-s" onClick={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}>Quitar los filtros</button></Message>
      )}
      {!searching && (s.error || s.allFailed) && total === 0 && (
        <Message icon="wifi-off" alert title="Las tiendas no han respondido" text="No hemos podido consultar los precios. Revisa tu conexión y vuelve a intentarlo."><button type="button" className="btn btn-p" onClick={s.rerun}>Reintentar</button></Message>
      )}
      {!searching && s.result && !s.allFailed && total === 0 && (
        <Message icon="search" title={`No encontramos «${text}»`} text="Prueba con otro nombre, en inglés o sin la edición. O mira alguno de estos:">{popular}</Message>
      )}
      {text.length < MIN_QUERY && <Message icon="search" title="¿No sabes por dónde empezar?" text="Estos son de los más buscados:">{popular}</Message>}
    </Page>
  );
}
