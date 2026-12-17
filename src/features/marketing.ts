import type { Deal } from './deals';
import type { FreeGame } from './freeGames';
import { endsInText } from './freeGames';
import { NINTENDO_MAX_DISCOUNT_PCT } from '../stores/nintendoGuard';
import { STORE_NAMES } from '../theme/stores';

/** Un tramo del vídeo pensado para CapCut: texto grande en pantalla + qué se ve de fondo. */
export interface Beat {
  /** Tramo en segundos, p. ej. «0-2 s». */
  at: string;
  /** Texto grande en pantalla (corto: se lee de un vistazo). */
  text: string;
  /** Qué clip de la app va de fondo. */
  screen: string;
}

/** Idea de vídeo corto (15-25 s, sin cara ni voz propia) lista para que Muse la pula: datos reales + borrador. */
export interface VideoIdea {
  kind: 'oferta' | 'gratis' | 'comparativa';
  /** Título del juego sobre el que va el vídeo (también es lo que se busca en la app al grabar). */
  game: string;
  hook: string;
  /** Nombre de la tienda (rótulo del clip). */
  store: string;
  /** Precio tal como se enseña («2,49 €») o «GRATIS»: el clip le hace zoom. */
  priceText: string;
  /** Portada para los primeros segundos del clip (la de la oferta o el juego gratis). */
  imageUrl?: string;
  /** Texto en pantalla por tramos. */
  beats: Beat[];
  /** Locución para la voz IA de CapCut (una sola frase corrida, ≈20 s). */
  voice: string;
  /** Comprobaciones antes de publicar. */
  checks: string[];
  caption: string;
  hashtags: string[];
  /** Solo ofertas: el mejor precio vivo iguala el mínimo del historial que guarda Gangazo. */
  atLow?: boolean;
}

const TAGS = ['#videojuegos', '#ofertas', '#gaming', '#steam', '#epicgames'];
const eur = (n: number, cur: string) => `${n.toFixed(2).replace('.', ',')} ${cur === 'EUR' ? '€' : cur}`;
const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const DLC_RE = /\b(dlc|season pass|expansion|soundtrack|ost|upgrade|add on|addon|content pack|costume|skin pack|artbook|character pack|booster pack|bonus content|missions and monsters|demo|beta)\b/;

/** Heurística por título: DLC, bandas sonoras, pases, mejoras… No son vídeos de «juego». */
export function looksLikeDlc(title: string): boolean {
  return DLC_RE.test(norm(title));
}

const EDITION_RE = /\b(edition|deluxe|ultimate|complete|goty|remastered|definitive|collection|reloaded|enhanced|directors cut|game of the year)\b/;

/** Detector de «título conocido»: coincide (o es una edición) de algún título de `tracked-games.json`. */
export function knownMatcher(tracked: string[]): (title: string) => boolean {
  const set = new Set(tracked.map(norm).filter(Boolean));
  return (title) => {
    const n = norm(title);
    if (!n) return false;
    if (set.has(n)) return true;
    // Una edición («X Deluxe Edition») cuenta; otro juego que solo empieza igual («The Forest Quartet») no.
    for (const t of set) if (n.startsWith(`${t} `) && EDITION_RE.test(n.slice(t.length))) return true;
    return false;
  };
}

export function dealIdea(d: Deal, atLow = false): VideoIdea {
  const store = STORE_NAMES[d.store];
  const now = eur(d.price, d.currency);
  const was = d.regularPrice != null ? eur(d.regularPrice, d.currency) : null;
  const third: Beat = atLow
    ? { at: '8-15 s', text: 'El más bajo que hemos registrado', screen: 'Ficha del juego: insignia de mínimo y gráfico de historial' }
    : d.discountPct >= 50
      ? { at: '8-15 s', text: `−${d.discountPct} %: compara antes de pagar`, screen: 'Filas por tienda; la mejor resaltada en amarillo' }
      : { at: '8-15 s', text: 'A veces no es la más barata', screen: 'Filas por tienda, comparando precios' };
  return {
    kind: 'oferta',
    game: d.title,
    hook: `${d.title} ahora a ${now}${was ? ` (antes ${was})` : ''}`,
    store,
    priceText: now,
    imageUrl: d.imageUrl,
    beats: [
      { at: '0-2,5 s', text: `${d.title} a ${now}`, screen: 'Portada del juego a pantalla completa con título y tienda' },
      { at: '2,5-6 s', text: `${was ? `Antes ${was} · ` : ''}${store}${d.discountPct > 0 ? ` · −${d.discountPct} %` : ''}`, screen: 'Búsqueda del juego en la app' },
      { ...third, at: '6-11 s', screen: 'Ficha con zoom y círculo en el precio' },
      { at: '11-16 s', text: 'Gratis y sin anuncios. Enlace en mi perfil', screen: '«Dónde comprarlo»: precios por tienda' },
    ],
    voice: `${d.title} está a ${now} en ${store}${d.discountPct > 0 ? `, un ${d.discountPct} por ciento menos` : ''}.${atLow ? ' Es el precio más bajo que hemos registrado.' : ' Compara en todas las tiendas antes de comprar.'} Gratis y sin anuncios, enlace en mi perfil.`,
    checks: ['Abre la tienda y comprueba que el precio sigue igual (los datos pueden tener horas).', ...(atLow ? ['«Más bajo registrado» es el historial de Gangazo, no de la tienda: no decir «mínimo histórico absoluto».'] : [])],
    caption: `${d.title}: ${now} en ${store}${d.discountPct > 0 ? ` (−${d.discountPct} %)` : ''}. Compara en 6 tiendas gratis.`,
    hashtags: TAGS,
    atLow,
  };
}

export function freeIdea(g: FreeGame, now: number): VideoIdea {
  const store = STORE_NAMES[g.store];
  const raw = endsInText(g.endsAt, now);
  const ends = raw ? raw.charAt(0).toLowerCase() + raw.slice(1) : null;
  return {
    kind: 'gratis',
    game: g.title,
    hook: `${g.title} es gratis en ${store}${ends ? `, ${ends}` : ''}`,
    store,
    priceText: 'GRATIS',
    imageUrl: g.imageUrl,
    beats: [
      { at: '0-2,5 s', text: `GRATIS: ${g.title}`, screen: 'Portada del juego a pantalla completa con título y tienda' },
      { at: '2,5-7 s', text: `En ${store}${ends ? ` · ${ends}` : ''}`, screen: '«Gratis esta semana» en la app, con zoom y círculo en «Gratis»' },
      { at: '7-12 s', text: 'Se queda en tu biblioteca para siempre', screen: 'Tarjeta del juego gratis' },
      { at: '12-16 s', text: 'Activa el aviso del próximo. Enlace en mi perfil', screen: 'Sección «Gratis esta semana»' },
    ],
    voice: `${g.title} es gratis en ${store}${ends ? `, ${ends}` : ''}. Canjéalo y es tuyo. Activa el aviso en la app y no te pierdas el próximo.`,
    checks: [`Abre ${store} y comprueba que sigue a 0 € y que el plazo es el indicado.`],
    caption: `${g.title}: gratis en ${store}${ends ? `, ${ends}` : ''}. Te aviso del próximo en la app.`,
    hashtags: [...TAGS, '#juegosgratis'],
  };
}

export interface PackOptions {
  /** Si se da, solo entran ofertas de títulos conocidos. */
  isKnown?: (title: string) => boolean;
  /** Títulos normalizados cuyo precio vivo iguala el mínimo del historial. */
  lows?: Set<string>;
  /** Títulos en cuarentena (decisión de Daniel): no salen aunque cumplan el resto. Coincide el título o una edición suya. */
  exclude?: string[];
}

/**
 * Ideas del día: gratis vigentes (máx. 2) y hasta 3 ofertas. Se descartan DLC y, con `isKnown`, los títulos poco conocidos;
 * las que están en su mínimo del historial van primero y después el mayor descuento. Si no hay ofertas buenas, salen menos ideas.
 */
export function buildPack(deals: Deal[], free: FreeGame[], now: number, opts: PackOptions = {}): VideoIdea[] {
  const out: VideoIdea[] = free.filter((g) => !looksLikeDlc(g.title)).slice(0, 2).map((g) => freeIdea(g, now));
  const seen = new Set(out.map((i) => i.game.toLowerCase()));
  const held = knownMatcher(opts.exclude ?? []);
  // Una oferta de Nintendo nunca cuenta como mínimo: su feed no es fiable.
  const isLow = (d: Deal) => d.store !== 'nintendo' && (opts.lows?.has(norm(d.title)) ?? false);
  const ranked = deals
    .filter((d) => !looksLikeDlc(d.title) && !held(d.title) && !(d.store === 'nintendo' && d.discountPct > NINTENDO_MAX_DISCOUNT_PCT) && (!opts.isKnown || opts.isKnown(d.title)))
    .sort((a, b) => Number(isLow(b)) - Number(isLow(a)) || b.discountPct - a.discountPct);
  for (const d of ranked) {
    if (out.filter((i) => i.kind === 'oferta').length >= 3) break;
    if (seen.has(d.title.toLowerCase())) continue;
    seen.add(d.title.toLowerCase());
    out.push(dealIdea(d, isLow(d)));
  }
  return out;
}

export function packToMarkdown(ideas: VideoIdea[], day: string): string {
  const lines = [`# Pack de vídeos · ${day}`, '', 'Borradores con datos reales para CapCut (texto grande en pantalla + locución IA, 15-25 s, sin cara). Pulir el tono y el gancho antes de grabar.', ''];
  ideas.forEach((i, n) => {
    lines.push(`## ${n + 1}. [${i.kind}${i.atLow ? ' · mínimo del historial' : ''}] ${i.game}`, `**Gancho:** ${i.hook}`, '', '**Texto en pantalla:**', ...i.beats.map((b) => `- ${b.at} · «${b.text}» · Pantalla: ${b.screen}`), '', `**Locución (CapCut):** ${i.voice}`, '', '**Antes de publicar:**', ...i.checks.map((c) => `- ${c}`), '', `**Pie:** ${i.caption}`, i.hashtags.join(' '), '');
  });
  return lines.join('\n');
}
