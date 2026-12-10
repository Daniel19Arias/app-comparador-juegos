/**
 * Genera public/sitemap.xml con las páginas fijas y la ficha de cada juego seguido (las mismas que se prerenderizan).
 * Uso: npx tsx --tsconfig scripts/tsconfig.json scripts/sitemap.ts   (volver a ejecutarlo al editar tracked-games.json)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { SITE_URL, trackedGameTitles } from '../src/features/seo';

const games: string[] = JSON.parse(readFileSync('data/tracked-games.json', 'utf8')).games;
const keys = [...trackedGameTitles(games).keys()].sort();
const urls = ['/', '/novedades', '/legal', ...keys.map((k) => `/juego/${encodeURIComponent(k)}`)];
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc></url>`).join('\n') + '\n</urlset>\n';
writeFileSync('public/sitemap.xml', xml);
console.log(`sitemap: ${urls.length} URLs`);
