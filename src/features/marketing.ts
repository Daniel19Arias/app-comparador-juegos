import type { Deal } from './deals';
import type { FreeGame } from './freeGames';
import { endsInText } from './freeGames';
import { STORE_NAMES } from '../theme/stores';

/** Idea de vídeo corto lista para que Muse (o tú) la pula: datos reales + borrador de gancho y pie. */
export interface VideoIdea {
  kind: 'oferta' | 'gratis' | 'comparativa';
  /** Título del juego sobre el que va el vídeo (también es lo que se busca en la app al grabar). */
  game: string;
  hook: string;
  script: string[];
  caption: string;
  hashtags: string[];
}

const TAGS = ['#videojuegos', '#ofertas', '#gaming', '#steam', '#epicgames'];
const eur = (n: number, cur: string) => `${n.toFixed(2).replace('.', ',')} ${cur === 'EUR' ? '€' : cur}`;

export function dealIdea(d: Deal): VideoIdea {
  const store = STORE_NAMES[d.store];
  const now = eur(d.price, d.currency);
  const was = d.regularPrice != null ? eur(d.regularPrice, d.currency) : null;
  return {
    kind: 'oferta',
    game: d.title,
    hook: `${d.title} ahora a ${now}${was ? ` (antes ${was})` : ''}`,
    script: [
      `Gancho (0-2 s): «${d.title} está a ${now} en ${store}».`,
      `Enseña la búsqueda del juego en la app y los precios por tienda.`,
      d.discountPct >= 50 ? `Subraya el −${d.discountPct} %: «de lo mejor que ha estado».` : `Compara con el resto de tiendas: «a veces no es la más barata».`,
      `Cierre: «Gratis y sin anuncios, enlace en mi perfil».`,
      `Antes de publicar: abre la tienda y comprueba que el precio sigue igual (los datos pueden tener horas).`,
    ],
    caption: `${d.title}: ${now} en ${store}${d.discountPct > 0 ? ` (−${d.discountPct} %)` : ''}. Compara en 6 tiendas gratis.`,
    hashtags: TAGS,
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
    script: [
      `Gancho (0-2 s): «Este juego es gratis${ends ? ` ${ends}` : ''}».`,
      `Enseña «Gratis esta semana» en la app y cómo canjearlo en ${store}.`,
      `Cierre: «Activa el aviso y no te pierdas el próximo».`,
    ],
    caption: `${g.title}: gratis en ${store}${ends ? `, ${ends}` : ''}. Te aviso del próximo en la app.`,
    hashtags: [...TAGS, '#juegosgratis'],
  };
}

/** Elige ideas del día: todos los gratis vigentes (máx. 2) y las mejores ofertas (máx. 3), sin repetir juego. */
export function buildPack(deals: Deal[], free: FreeGame[], now: number): VideoIdea[] {
  const out: VideoIdea[] = free.slice(0, 2).map((g) => freeIdea(g, now));
  const seen = new Set(out.map((i) => i.game.toLowerCase()));
  for (const d of [...deals].sort((a, b) => b.discountPct - a.discountPct)) {
    if (out.filter((i) => i.kind === 'oferta').length >= 3) break;
    if (seen.has(d.title.toLowerCase())) continue;
    seen.add(d.title.toLowerCase());
    out.push(dealIdea(d));
  }
  return out;
}

export function packToMarkdown(ideas: VideoIdea[], day: string): string {
  const lines = [`# Pack de vídeos · ${day}`, '', 'Borradores con datos reales. Pulir el tono y el gancho antes de grabar.', ''];
  ideas.forEach((i, n) => {
    lines.push(`## ${n + 1}. [${i.kind}] ${i.game}`, `**Gancho:** ${i.hook}`, '', ...i.script.map((s) => `- ${s}`), '', `**Pie:** ${i.caption}`, i.hashtags.join(' '), '');
  });
  return lines.join('\n');
}
