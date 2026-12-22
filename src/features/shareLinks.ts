import { PUBLIC_BASE_URL, gameUrl } from './share';
import { STORE_NAMES } from '../theme/stores';
import type { StoreId } from '../stores/types';
import { endsAtText } from './freshness';
import { formatMoney } from './money';

/** Enlace de WhatsApp con el texto ya escrito (abre la app o WhatsApp Web; el usuario elige el chat). */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Enlace de Telegram para compartir un texto con una dirección (el usuario elige el chat). */
export function telegramShareUrl(url: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
}

/**
 * Canal de Telegram de Gangazo: PENDIENTE. Solo existe si se configura `EXPO_PUBLIC_TELEGRAM_CHANNEL` (https://t.me/…);
 * sin ella no se enseña nada (no se inventa ninguna dirección).
 */
export function telegramChannelUrl(): string | null {
  const v = process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL?.trim();
  return v && /^https:\/\/t\.me\/\S+$/.test(v) ? v : null;
}

export interface SharePart { text: string; url: string }

/** Texto + enlace para un juego: título, mejor precio y tienda (si los hay) y la ficha en Gangazo. */
export function gameShareParts(title: string, priceText: string | null, store: StoreId | null, key: string, base: string = PUBLIC_BASE_URL): SharePart {
  const head = priceText && store ? `${title}: ${priceText} en ${STORE_NAMES[store]}` : title;
  return { text: `${head}. Compara su precio en 6 tiendas con Gangazo.`, url: gameUrl(key, base) };
}

/** Texto + enlace para un juego GRATIS vigente: título, tienda, hasta cuándo (solo si la tienda da fecha) y /gratis de Gangazo. */
export function freeShareParts(title: string, store: StoreId, endsAt: number | null, now: number, base: string = PUBLIC_BASE_URL, regular?: { regularPrice?: number | null; currency?: string | null }): SharePart {
  const before = regular && regular.regularPrice != null && regular.currency ? ` (antes ${formatMoney(regular.regularPrice, regular.currency)})` : '';
  const ends = endsAtText(endsAt, now);
  const when = ends ? ` ${ends}.` : '';
  return { text: `${title} está GRATIS en ${STORE_NAMES[store]}${before}.${when} Más juegos gratis en Gangazo.`, url: `${base.replace(/\/+$/, '')}/gratis` };
}

/** Mensaje completo para WhatsApp (texto + enlace en líneas separadas). */
export const shareMessage = (p: SharePart): string => `${p.text}\n${p.url}`;
