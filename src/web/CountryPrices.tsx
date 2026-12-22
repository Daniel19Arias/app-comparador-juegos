import { useEffect, useRef, useState } from 'react';
import type { CountryPrice } from '../features/otherCountries';
import { formatMoney } from '../features/money';
import type { GameResult } from '../services/grouping';
import { fetchCountryPrices } from '../services/otherCountries';
import { STORE_NAMES } from '../theme/stores';
import { Out } from './links';

/** Precio del juego en otros países, solo si se pide. Sin convertir monedas: es una referencia. */
export function CountryPrices({ game }: { game: Pick<GameResult, 'key' | 'title'> }) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [rows, setRows] = useState<CountryPrice[]>([]);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => {
    setState('idle');
    setRows([]);
    return () => ctrl.current?.abort();
  }, [game.key]);
  const load = () => {
    const c = new AbortController();
    ctrl.current = c;
    setState('loading');
    fetchCountryPrices(game, c.signal)
      .then((r) => { if (!c.signal.aborted) { setRows(r); setState('done'); } })
      .catch(() => { if (!c.signal.aborted) setState('error'); });
  };
  return (
    <section className="box" aria-labelledby="paises">
      <h2 className="h2" id="paises">En otros países</h2>
      {state !== 'done' && <button type="button" className="btn btn-s btn-m" disabled={state === 'loading'} onClick={load}>{state === 'loading' ? 'Consultando…' : 'Ver precios en otros países'}</button>}
      <div role="status">
        {state === 'error' && <p className="sm err">No se ha podido consultar. Inténtalo de nuevo.</p>}
        {state === 'done' && (
          <ul role="list">
            {rows.map((r) => (
              <li key={r.code} className="offer" style={{ minHeight: 56 }}>
                <p className="grow b">{r.status === 'ok' && r.offer ? <Out className="stretch" href={r.offer.url}>{r.name}</Out> : r.name}</p>
                <div className="end">{r.status === 'ok' && r.offer?.price != null ? <><p className="b num">{formatMoney(r.offer.price, r.offer.currency)}</p><p className="xs muted">{STORE_NAMES[r.offer.store]}</p></> : <p className="sm muted">{r.status === 'error' ? 'No ha respondido' : 'Sin precio'}</p>}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="xs muted" style={{ marginTop: 12 }}>Es solo una referencia: muchas tiendas no dejan comprar con otra región. Cada precio va en la moneda de su país.</p>
    </section>
  );
}
