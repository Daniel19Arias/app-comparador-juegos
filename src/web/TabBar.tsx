import { usePathname } from 'expo-router';
import type { IconName } from '../components/iconPaths';
import { useAlertBadge } from '../features/badgeStore';
import { useIndexView } from './Header';
import { Ico } from './icons';
import { A } from './links';

const TABS: { href: string; text: string; icon: IconName }[] = [
  { href: '/', text: 'Inicio', icon: 'house' },
  { href: '/ofertas', text: 'Ofertas', icon: 'tag' },
  { href: '/gratis', text: 'Gratis', icon: 'gift' },
  { href: '/novedades', text: 'Novedades', icon: 'sparkles' },
  { href: '/?fav=1', text: 'Favoritos', icon: 'bookmark' },
];

/** Barra inferior del móvil. Ocupa su sitio debajo de la página, así que nunca tapa contenido. */
export function TabBar() {
  const path = usePathname();
  const view = useIndexView();
  const badge = useAlertBadge();
  const current = path !== '/' ? path : view === 'favorites' ? '/?fav=1' : view === 'home' ? '/' : null;
  return (
    <nav className="tabs" aria-label="Secciones">
      {TABS.map((t) => {
        const count = t.icon === 'bookmark' ? badge : 0;
        return (
          <A key={t.href} href={t.href} aria-current={t.href === current ? 'page' : undefined}>
            <Ico name={t.icon} size={22} />
            {t.text}
            {count > 0 && <span className="badge">{count}<span className="vh"> {count === 1 ? 'aviso cumplido' : 'avisos cumplidos'}</span></span>}
          </A>
        );
      })}
    </nav>
  );
}
