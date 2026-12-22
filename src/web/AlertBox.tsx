import { useId, useState, type FormEvent } from 'react';
import { parsePct, parseTarget, ruleText, suggestTargets, type AlertKind, type PriceAlert } from '../features/alerts';
import { formatMoney } from '../features/money';
import type { GameResult } from '../services/grouping';
import { Ico } from './icons';

const KINDS: { value: AlertKind; label: string }[] = [
  { value: 'price', label: 'Baja de un precio' },
  { value: 'discount', label: 'Tiene un descuento' },
  { value: 'low', label: 'Llega a su mínimo registrado' },
];

/** Aviso de precio de un juego. Se guarda en este dispositivo y se comprueba al abrir la web. */
export function AlertBox({ game, current, onSet, onClear }: { game: GameResult; current?: PriceAlert; onSet: (a: PriceAlert) => void; onClear: () => void }) {
  const id = useId();
  const [kind, setKind] = useState<AlertKind>('price');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const best = game.best;
  if (!best || best.price == null) return null;
  const price = best.price;
  const base = { key: game.key, title: game.title, currency: best.currency };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (kind === 'low') { onSet({ ...base, target: price, kind }); return; }
    const value = kind === 'price' ? parseTarget(text) : parsePct(text);
    if (value == null) { setError(kind === 'price' ? 'Escribe un importe, por ejemplo 19,99.' : 'Escribe un descuento entre 5 y 95.'); return; }
    onSet(kind === 'price' ? { ...base, target: value } : { ...base, target: price, kind, pct: value });
    setText('');
  };

  return (
    <section className="box" aria-labelledby={id}>
      <h2 className="h2" id={id}>Aviso de precio</h2>
      <div role="status">
        {current && <p className="b" style={{ display: 'flex', gap: 8 }}><Ico name="bell-ring" />Aviso activo: {ruleText(current, formatMoney)}</p>}
      </div>
      {current ? (
        <div className="acts-l"><button type="button" className="btn btn-s btn-m" onClick={onClear}>Quitar el aviso</button></div>
      ) : (
        <form onSubmit={save} noValidate>
          <label className="lbl" htmlFor={`${id}-k`}>Avísame si</label>
          <select id={`${id}-k`} className="inp" value={kind} onChange={(e) => { setKind(e.target.value as AlertKind); setText(''); setError(null); }}>
            {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
          {kind !== 'low' && (
            <>
              <label className="lbl" htmlFor={`${id}-v`}>{kind === 'price' ? `Precio en ${best.currency}` : 'Descuento mínimo (%)'}</label>
              <input id={`${id}-v`} className="inp" inputMode="decimal" autoComplete="off" placeholder={kind === 'price' ? String(Math.max(1, Math.floor(price * 0.8))) : '30'} value={text} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} onChange={(e) => { setText(e.target.value); setError(null); }} />
            </>
          )}
          {error && <p id={`${id}-e`} className="xs err" role="alert">{error}</p>}
          {kind === 'price' && (
            <div className="acts-l">
              {suggestTargets(price).map((t) => <button key={t} type="button" className="chip" onClick={() => onSet({ ...base, target: t })}>Si baja de {formatMoney(t, best.currency)}</button>)}
            </div>
          )}
          <div className="acts-l"><button type="submit" className="btn btn-p btn-m">Crear aviso</button></div>
        </form>
      )}
      <p className="xs muted" style={{ marginTop: 12 }}>Lo comprobamos cada vez que abres Gangazo. Se guarda solo en este dispositivo.</p>
    </section>
  );
}
