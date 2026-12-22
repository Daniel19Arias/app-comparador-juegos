import { useEffect, type ReactNode } from 'react';
import { Header } from './Header';
import { Shell } from './Shell';
import { TabBar } from './TabBar';
import { useWebTheme } from './theme';
import { useMounted } from './useMounted';

/** Marco de la web: cabecera, la página y la barra inferior del móvil. `children`: las pantallas de Expo Router, solo en el navegador. */
export function WebLayout({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  useWebTheme();
  useEffect(() => { document.documentElement.removeAttribute('data-boot'); }, []);
  return (
    <div className="app">
      <Header />
      <div className="screens">{mounted ? children : <Shell />}</div>
      <TabBar />
    </div>
  );
}
