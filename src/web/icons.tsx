import { ICON_PATHS, type IconName } from '../components/iconPaths';
import type { StoreId } from '../stores/types';
import { STORE_COLORS } from '../theme/stores';
import { LOGO_PATHS, type LogoName } from './logos';

/** Icono decorativo: el nombre accesible lo da el botón o enlace que lo lleva. Hereda el color del texto. */
export function Ico({ name, size = 20, fill = false }: { name: IconName; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

/** Logotipo de un servicio (WhatsApp, Telegram, GitHub) en el color del texto. */
export function Logo({ name, size = 20 }: { name: LogoName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={LOGO_PATHS[name]} />
    </svg>
  );
}

const hasLogo = (store: StoreId): store is StoreId & LogoName => store in LOGO_PATHS;

/** Cuadro con el color de la tienda y su logotipo en blanco. */
export function StoreMark({ store, size = 40 }: { store: StoreId; size?: number }) {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none', width: size, height: size, borderRadius: size >= 32 ? 8 : 6, background: STORE_COLORS[store], color: '#fff' }}>
      {hasLogo(store) && <Logo name={store} size={Math.round(size * 0.58)} />}
    </span>
  );
}

/** Icono de Gangazo. El dibujo se simplifica solo a tamaños pequeños (`public/icon.svg`). */
export const BrandMark = ({ size = 32 }: { size?: number }) => <img src="/icon.svg" width={size} height={size} alt="" />;
