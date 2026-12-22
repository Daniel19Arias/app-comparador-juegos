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

/** Marca de Gangazo: la etiqueta de precio con el mando, como el icono de la app. `id` distinto por copia (el degradado es por id). */
export function BrandMark({ size = 32, id }: { size?: number; id: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2B2A66" />
          <stop offset=".5" stopColor="#17153F" />
          <stop offset="1" stopColor="#2A2378" />
        </linearGradient>
      </defs>
      <rect width="1024" height="1024" rx="232" fill={`url(#${id})`} />
      <path d="M224 385 L753 254 Q782 247 789 276 L899 716 Q906 745 877 752 L349 884 Q320 891 300 869 L140 699 Q120 678 127 649 L188 421 Q195 392 224 385Z" fill="#FFD60A" />
      <circle cx="239" cy="647" r="31" fill="#1B1950" />
      <g fill="#0C0F2D">
        <circle cx="392" cy="692" r="80" />
        <circle cx="667" cy="623" r="81" />
        <path d="M394 600 L623 543" stroke="#0C0F2D" strokeWidth="182" strokeLinecap="round" />
      </g>
      <path d="M339 597 L395 583 M360 562 L374 618" stroke="#FFD60A" strokeWidth="21" strokeLinecap="round" />
      <g fill="#FFD60A">
        <circle cx="617" cy="505" r="16" />
        <circle cx="663" cy="528" r="16" />
        <circle cx="588" cy="547" r="16" />
        <circle cx="633" cy="570" r="16" />
      </g>
      <circle cx="725" cy="261" r="119" fill="#17153F" />
      <circle cx="725" cy="261" r="106" fill="#FF3B30" />
      <path d="M758 196 L693 325" stroke="#fff" strokeWidth="21" />
      <circle cx="674" cy="230" r="18" fill="none" stroke="#fff" strokeWidth="20" />
      <circle cx="776" cy="291" r="18" fill="none" stroke="#fff" strokeWidth="20" />
    </svg>
  );
}
