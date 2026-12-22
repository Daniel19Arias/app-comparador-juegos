/**
 * Genera public/sitemap.xml con las páginas fijas y la ficha de cada juego seguido.
 * Uso: npx tsx --tsconfig scripts/tsconfig.json scripts/sitemap.ts   (volver a ejecutarlo al editar tracked-games.json)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { STORE_PAGE_IDS } from '../src/features/storePages';
import { normalizeTitle } from '../src/services/grouping';

const BASE = 'https://app-comparador-juegos.vercel.app';
const games: string[] = JSON.parse(readFileSync('data/tracked-games.json', 'utf8')).games;
const keys = [...new Set(games.map(normalizeTitle).filter(Boolean))].sort();
const urls = ['/', '/novedades', '/ofertas', '/metodo', '/instalar', '/gratis', '/rebajas', '/juegos', ...STORE_PAGE_IDS.map((s) => `/tienda/${s}`), '/legal', ...keys.map((k) => `/juego/${encodeURIComponent(k)}`)];
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${BASE}${u}</loc></url>`).join('\n') + '\n</urlset>\n';
writeFileSync('public/sitemap.xml', xml);
console.log(`sitemap: ${urls.length} URLs`);
