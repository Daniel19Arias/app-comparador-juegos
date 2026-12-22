import { ruleText, type AlertHit } from '../features/alerts';
import { formatMoney } from '../features/money';
import type { StoreId } from '../stores/types';
import { STORE_NAMES } from '../theme/stores';
import { Ico } from './icons';
import { Out } from './links';

/** Avisos cumplidos: el juego ya está al precio que se pidió. */
export function AlertHits({ hits, onDismiss }: { hits: AlertHit[]; onDismiss: (key: string) => void }) {
  if (hits.length === 0) return null;
  return (
    <ul className="hits" role="list" aria-label="Avisos cumplidos">
      {hits.map((h) => {
        const store = STORE_NAMES[h.store as StoreId] ?? h.store;
        return (
          <li key={h.alert.key} className="note note-w band">
            <Ico name="bell-ring" />
            <p className="grow"><Out className="hit" href={h.url}>{h.alert.title}: {formatMoney(h.price, h.alert.currency)} en {store}</Out><br /><span className="xs">Tu aviso: {ruleText(h.alert, formatMoney)}</span></p>
            <button type="button" className="ib" aria-label={`Quitar el aviso de ${h.alert.title}`} onClick={() => onDismiss(h.alert.key)}><Ico name="x" /></button>
          </li>
        );
      })}
    </ul>
  );
}
