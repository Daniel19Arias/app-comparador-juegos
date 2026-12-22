import { dealStores, type Deal } from '../features/deals';
import { dealFichaKey } from '../features/dealVariants';
import { formatMoney } from '../features/money';
import { A, gameHref } from './links';
import { Cover, pctText, Was } from './ui';

export interface TileProps {
  href: string;
  title: string;
  uri?: string | null;
  /** Línea pequeña bajo el título: tiendas, puesto, fecha. */
  meta?: string;
  price?: string | null;
  was?: string | null;
  pct?: number | null;
  /** Portada visible nada más abrir: se carga con prioridad. */
  eager?: boolean;
}

/** Tarjeta de juego: portada, título, dato y precio. Toda ella es el enlace a la ficha. */
export function Tile({ href, title, uri, meta, price, was, pct, eager }: TileProps) {
  return (
    <li className="tile">
      <Cover uri={uri} title={title} eager={eager}>{pct ? <span className="tag">{pctText(pct)}</span> : null}</Cover>
      <div className="tile-b">
        <h3 className="tile-t"><A className="stretch" href={href}>{title}</A></h3>
        {meta && <p className="tile-s">{meta}</p>}
        {price && (
          <p className="tile-p">
            <span className="price">{price}</span>
            {was && <Was>{was}</Was>}
            {pct ? <span className="tag">{pctText(pct)}</span> : null}
          </p>
        )}
      </div>
    </li>
  );
}

export function DealTile({ deal, eager }: { deal: Deal; eager?: boolean }) {
  return (
    <Tile
      href={gameHref(dealFichaKey(deal.title))}
      title={deal.title}
      uri={deal.imageUrl}
      meta={dealStores(deal)}
      price={formatMoney(deal.price, deal.currency)}
      was={deal.regularPrice != null ? formatMoney(deal.regularPrice, deal.currency) : null}
      pct={deal.discountPct}
      eager={eager}
    />
  );
}

/** Rejilla de ofertas. `eager`: cuántas portadas caben en la primera pantalla. */
export function DealGrid({ deals, eager = 0 }: { deals: Deal[]; eager?: number }) {
  return (
    <ul className="tiles" role="list">
      {deals.map((d, i) => <DealTile key={d.key} deal={d} eager={i < eager} />)}
    </ul>
  );
}
