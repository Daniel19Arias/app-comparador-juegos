// Genera data/tracked-candidates.json con los más vendidos/esperados de Steam (excluye lo ya seguido). Uso: node scripts/gen-candidates.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[™®©]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const clean = (s) => s.replace(/[™®©]/g, '').replace(/\s+/g, ' ').trim();
const BAD = /soundtrack|\bost\b|demo\b|playtest|dedicated server|\bbeta\b|\bdlc\b|season pass|expansion pass|artbook|wallpaper|bundle\b|\bpack\b|upgrade|supporter|test server|sdk\b|tool\b/i;
const existing = JSON.parse(readFileSync('data/tracked-games.json', 'utf8')).games;
const have = new Set(existing.map(norm));
const out = []; const seen = new Set(have);
const sources = [['topsellers', 900], ['popularnew', 200], ['specials', 200], ['popularwishlist', 100]];
for (const [filter, max] of sources) {
  let got = 0;
  for (let start = 0; start < max; start += 100) {
    const url = `https://store.steampowered.com/search/results/?query&start=${start}&count=100&filter=${filter}&cc=ES&l=english&json=1&category1=998`;
    try {
      const r = await fetch(url); const d = await r.json();
      for (const it of d.items ?? []) {
        const t = clean(it.name); const k = norm(t);
        if (!k || BAD.test(t) || t.length > 60 || /[^\x20-\x7E¡-ÿ]/.test(t) || seen.has(k)) continue;
        seen.add(k); out.push(t); got++;
      }
    } catch (e) { console.error(filter, start, String(e).slice(0, 80)); }
    await new Promise((r) => setTimeout(r, 600));
  }
  console.error(filter, 'nuevos', got);
}
writeFileSync('data/tracked-candidates.json', JSON.stringify(out.slice(0, 730), null, 2) + '\n');
console.error('total candidatos', Math.min(out.length, 730), 'existentes', existing.length);
