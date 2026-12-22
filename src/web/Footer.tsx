import { useId } from 'react';
import { FEEDBACK_ENABLED } from '../features/accountsConfig';
import { GITHUB_URL } from '../features/share';
import { STORE_PAGE_IDS } from '../features/storePages';
import { STORE_NAMES } from '../theme/stores';
import { BrandMark } from './icons';
import { A, Out } from './links';

const COMPARE = [
  { href: '/ofertas', text: 'Ofertas' },
  { href: '/gratis', text: 'Juegos gratis' },
  { href: '/rebajas', text: 'Rebajas de Steam' },
  { href: '/novedades', text: 'Novedades' },
  { href: '/?fav=1', text: 'Favoritos' },
];
const HELP = [
  { href: '/metodo', text: 'Cómo comprobamos los precios' },
  { href: '/instalar', text: 'Instalar la app' },
  { href: '/ajustes', text: 'Ajustes' },
  ...(FEEDBACK_ENABLED ? [{ href: '/comentarios', text: 'Enviar comentarios' }] : []),
  { href: '/legal', text: 'Aviso legal y privacidad' },
];

function Column({ title, links, children }: { title: string; links: { href: string; text: string }[]; children?: React.ReactNode }) {
  return (
    <nav aria-label={title}>
      <h2>{title}</h2>
      <ul>
        {links.map((l) => <li key={l.href}><A href={l.href}>{l.text}</A></li>)}
        {children}
      </ul>
    </nav>
  );
}

/** Pie de todas las páginas. Va dentro de cada una (`Page`), al final de su contenido. */
export function Footer() {
  const mark = useId();
  return (
    <footer className="ftr">
      <div className="wrap">
        <div className="ftr-g">
          <div>
            <A className="brand" href="/"><BrandMark id={mark} size={28} />Gangazo</A>
            <p>Compara precios de videojuegos en tiendas oficiales. Sin cuenta, sin anuncios y sin cookies.</p>
          </div>
          <Column title="Comparar" links={COMPARE} />
          <Column title="Tiendas" links={STORE_PAGE_IDS.map((id) => ({ href: `/tienda/${id}`, text: STORE_NAMES[id] }))} />
          <Column title="Ayuda" links={HELP}>
            <li><Out href={GITHUB_URL}>GitHub</Out></li>
          </Column>
        </div>
        <p className="ftr-n">
          Precios orientativos: al comprar, manda el precio de la tienda. Gangazo es independiente de las tiendas. Los enlaces a Instant Gaming (reventa de claves) son de afiliado: si compras allí, puede darnos una comisión sin coste para ti.
        </p>
      </div>
    </footer>
  );
}
