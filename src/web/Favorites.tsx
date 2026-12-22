import { useEffect, useMemo, useState } from 'react';
import { ImportCenter } from '../components/ImportCenter';
import { ruleText } from '../features/alerts';
import { FAV_SORTS, FAV_SORT_KEY, parseFavSort, sortFavorites, type FavSort } from '../features/favSort';
import { ageText, changeText, dropsSummary } from '../features/lastPrices';
import { formatMoney } from '../features/money';
import { getAppStorage } from '../features/storage';
import { AUTO_PRICES, useLivePrices, type LivePrice } from '../features/useLivePrices';
import { useAlerts, useCountry, useFavorites, useOwned } from '../features/useStoredState';
import { useSyncTick } from '../services/sync';
import { STORE_NAMES } from '../theme/stores';
import { AlertHits } from './AlertHits';
import { Chip, Select } from './controls';
import { focusSearch } from './focus';
import { Ico } from './icons';
import { A, gameHref } from './links';
import { Cover, Message, Page, pctText } from './ui';

type Tab = 'all' | 'alert' | 'sale';
const SORTS = FAV_SORTS.map(([value, label]) => ({ value, label: value === 'name' ? 'De la A a la Z' : label }));

/** Orden de la lista, recordado en este dispositivo (y en la cuenta). */
function useFavSort(): [FavSort, (sort: FavSort) => void] {
  const [sort, setSort] = useState<FavSort>('added');
  const tick = useSyncTick();
  useEffect(() => { void Promise.resolve(getAppStorage().getItem(FAV_SORT_KEY)).then((v) => setSort(parseFavSort(v))).catch(() => {}); }, [tick]);
  return [sort, (next) => { setSort(next); void Promise.resolve(getAppStorage().setItem(FAV_SORT_KEY, next)).catch(() => {}); }];
}

/** Juegos guardados con su mejor precio de hoy, sus avisos y lo que han bajado desde la última visita. */
export function FavoritesPage() {
  const [country] = useCountry();
  const { favorites, remove, addMany } = useFavorites();
  const { get, clear, hits } = useAlerts(country);
  const owned = useOwned();
  const [limit, setLimit] = useState(AUTO_PRICES);
  const { live, saved } = useLivePrices(favorites, country, owned.isOwned, limit);
  const [tab, setTab] = useState<Tab>('all');
  const [sort, setSort] = useFavSort();

  // Precio de cada uno: el de ahora o, si la tienda no responde, el último guardado (con su antigüedad).
  const rows = useMemo(() => new Map(favorites.map((f) => {
    const now = live[f.key];
    const last = saved[f.key];
    const price: LivePrice | undefined = now ?? (last ? { price: last.price, currency: last.currency, store: last.store as LivePrice['store'], saving: last.saving } : undefined);
    const prev = last?.prev ?? (now && last && last.price !== now.price ? last.price : undefined);
    return [f.key, { price, prev, age: !now && last ? ageText(last.at) : null }] as const;
  })), [favorites, live, saved]);

  const mine = (key: string) => !owned.isOwned(key);
  const lists: Record<Tab, typeof favorites> = {
    all: favorites,
    alert: favorites.filter((f) => get(f.key)),
    sale: favorites.filter((f) => (rows.get(f.key)?.price?.saving ?? 0) > 0),
  };
  const shown = sortFavorites(lists[tab], sort, (key) => rows.get(key)?.price);
  const drops = dropsSummary(favorites.filter((f) => mine(f.key)).flatMap((f) => {
    const r = rows.get(f.key);
    return r?.price ? [{ price: r.price.price, currency: r.price.currency, prev: r.prev }] : [];
  }));

  return (
    <Page label="Favoritos" title="Favoritos | Gangazo">
      <h1 className="h1">Favoritos</h1>
      <p className="lead">Tus juegos guardados, con su mejor precio de hoy. Se guardan en este dispositivo, sin cuenta.</p>
      <AlertHits hits={hits} onDismiss={clear} />
      {favorites.length === 0 ? (
        <Message icon="bookmark" title="Aún no tienes favoritos" text="Guarda un juego con el marcador que sale junto a su nombre y aquí verás su mejor precio cada vez que entres.">
          <button type="button" className="btn btn-p" onClick={focusSearch}>Buscar un juego</button>
          <A className="btn btn-s" href="/ofertas">Ver ofertas</A>
        </Message>
      ) : (
        <>
          {drops.count > 0 && <p className="note" style={{ marginTop: 16 }}><span className="b">{drops.text}</span> desde la última vez.</p>}
          <div className="filters" role="group" aria-label="Filtros">
            <Chip on={tab === 'all'} onClick={() => setTab('all')}>Todos ({lists.all.length})</Chip>
            <Chip on={tab === 'alert'} onClick={() => setTab('alert')}>Con aviso ({lists.alert.length})</Chip>
            <Chip on={tab === 'sale'} onClick={() => setTab('sale')}>En oferta ({lists.sale.length})</Chip>
            <Select label="Ordenar" value={sort} options={SORTS} onChange={(v) => setSort(v as FavSort)} />
          </div>
          {shown.length === 0 ? (
            <Message icon={tab === 'sale' ? 'tag' : 'bell'} title={tab === 'sale' ? 'Ninguno está en oferta ahora mismo' : 'Ninguno tiene aviso de precio'} text={tab === 'sale' ? undefined : 'Abre un juego y crea su aviso: te lo diremos aquí cuando baje.'} />
          ) : (
            <ul className="rows" role="list">
              {shown.map((f) => {
                const r = rows.get(f.key);
                const p = r?.price;
                const alert = get(f.key);
                const change = p && mine(f.key) ? changeText({ price: p.price, currency: p.currency, prev: r?.prev }, formatMoney) : null;
                const info = mine(f.key) ? [change, alert ? `Aviso: ${ruleText(alert, formatMoney)}` : null, r?.age ? `Precio de ${r.age}` : null].filter(Boolean).join(' · ') : 'Ya lo tienes';
                return (
                  <li key={f.key} className="row res">
                    <Cover className="thumb" uri={f.imageUrl} title={f.title} size="sm" />
                    <div className="grow">
                      <h2 className="row-t clamp2"><A className="stretch" href={gameHref(f.key)}>{f.title}</A></h2>
                      {info && <p className="xs muted">{info}</p>}
                    </div>
                    <div className="end">
                      {p ? (
                        <>
                          <p className="tile-p" style={{ paddingTop: 0 }}><span className="price">{p.price === 0 ? 'Gratis' : formatMoney(p.price, p.currency)}</span>{p.saving != null && p.saving > 0 && <span className="tag">{pctText(p.saving)}</span>}</p>
                          <p className="xs muted">{STORE_NAMES[p.store]}</p>
                        </>
                      ) : mine(f.key) && <p className="xs muted">Ábrelo para ver su precio</p>}
                    </div>
                    <button type="button" className="ib fav above" aria-label={`Quitar ${f.title} de favoritos`} onClick={() => remove(f.key)}><Ico name="x" /></button>
                  </li>
                );
              })}
            </ul>
          )}
          {favorites.length > limit && (
            <div className="acts-c"><button type="button" className="btn btn-s" onClick={() => setLimit(favorites.length)}>Consultar el precio de los otros {favorites.length - limit}</button></div>
          )}
        </>
      )}
      <details className="box faq" style={{ marginTop: 32 }}>
        <summary>Importar mi lista de deseos o mi biblioteca (Steam, Epic, GOG)<Ico name="chevron-down" size={18} /></summary>
        <ImportCenter onImportFavorites={addMany} onAddOwned={owned.addMany} ownedCount={owned.owned.length} />
      </details>
    </Page>
  );
}
