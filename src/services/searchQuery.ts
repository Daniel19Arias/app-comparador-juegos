import tracked from '../../data/tracked-games.json';
import { matchWords, normalizeTitle } from './grouping';

/**
 * Lo que la gente escribe no siempre es lo que las tiendas entienden: apodos («bg3», «cod mw3») y erratas («sequiro»).
 * Aquí se traduce a un título que sí encuentran. Solo apodos inequívocos, revisados a mano.
 */
const NICKNAMES: Record<string, string> = {
  bg3: "Baldur's Gate 3", botw: 'Zelda Breath of the Wild', totk: 'Zelda Tears of the Kingdom', cs2: 'Counter-Strike 2', csgo: 'Counter-Strike 2',
  dbd: 'Dead by Daylight', dmc5: 'Devil May Cry 5', ets2: 'Euro Truck Simulator 2', fifa: 'EA SPORTS FC', gow: 'God of War', hfw: 'Horizon Forbidden West',
  hzd: 'Horizon Zero Dawn', kcd: 'Kingdom Come Deliverance', kcd2: 'Kingdom Come: Deliverance II', kh3: 'Kingdom Hearts III', l4d2: 'Left 4 Dead 2',
  mk1: 'Mortal Kombat 1', mk11: 'Mortal Kombat 11', mk8: 'Mario Kart 8', msfs: 'Microsoft Flight Simulator', nms: "No Man's Sky", p3r: 'Persona 3 Reload',
  p5r: 'Persona 5 Royal', poe2: 'Path of Exile 2', r6: 'Rainbow Six Siege', rdr: 'Red Dead Redemption', rdr2: 'Red Dead Redemption 2',
  spiderman: "Marvel's Spider-Man", 'spiderman 2': "Marvel's Spider-Man 2", ssbu: 'Super Smash Bros Ultimate', tlou: 'The Last of Us', tlou2: 'The Last of Us Part II', tw3: 'The Witcher 3', w3: 'The Witcher 3', acnh: 'Animal Crossing New Horizons',
};
/** Saga abreviada seguida de algo más: «gta 5», «ff7», «re4», «ac shadows». */
const SERIES: [RegExp, string][] = [
  [/^gta(?:\s|$|(?=[\dv]))(.*)$/, 'Grand Theft Auto'],
  [/^cod(?:\s|$|(?=(?:mw|bo)?\d))(.*)$/, 'Call of Duty'],
  [/^ac (.+)$/, "Assassin's Creed"],
  [/^bf ?(\d.*)$/, 'Battlefield'],
  [/^ff ?((?:\d|[ivx]+\b).*)$/, 'Final Fantasy'],
  [/^re ?(\d.*)$/, 'Resident Evil'],
  [/^ds ?([123])$/, 'Dark Souls'],
  [/^mgs(?:\s|$|(?=[\dv]))(.*)$/, 'Metal Gear Solid'],
  [/^nfs(?:\s|$)(.*)$/, 'Need for Speed'],
  [/^civ ?(\d.*|[ivx]+)?$/, 'Civilization'],
  [/^fm ?(\d\d)$/, 'Football Manager'],
];
const COD_PARTS: [RegExp, string][] = [[/\bmw ?(\d)?\b/, 'Modern Warfare $1'], [/\bbo ?(\d)?\b/, 'Black Ops $1'], [/\bww2\b/, 'WWII']];

/** Título completo de un apodo o una abreviatura; null si no es ninguna. */
export function expandNickname(query: string): string | null {
  const q = normalizeTitle(query);
  if (Object.prototype.hasOwnProperty.call(NICKNAMES, q)) return NICKNAMES[q];
  for (const [re, series] of SERIES) {
    const m = re.exec(q);
    if (!m) continue;
    let rest = m[1] ?? '';
    if (series === 'Call of Duty') for (const [part, full] of COD_PARTS) rest = rest.replace(part, (_all, n?: string) => full.replace('$1', n ?? ''));
    const tidy = rest.split(' ').filter(Boolean).map((w) => (/^[ivx]+$/.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)));
    return [series, ...tidy].join(' ');
  }
  return null;
}

/** Juegos muy buscados que no están en la lista seguida (casi todos de Nintendo o gratuitos): solo sirven para corregir erratas. */
const KNOWN = [
  'The Legend of Zelda', 'Super Mario Odyssey', 'Mario Kart World', 'Mario Party', 'Pokemon Escarlata', 'Pokemon Purpura', 'Kirby', 'Metroid Prime', 'Splatoon',
  'Super Smash Bros Ultimate', 'Animal Crossing', 'Donkey Kong Bananza', 'Fire Emblem', 'Xenoblade Chronicles', 'Pikmin', "Luigi's Mansion", 'Fortnite', 'Valorant', 'Roblox',
  'Genshin Impact', 'Uncharted', 'Devil May Cry', 'Kingdom Hearts', 'Crash Bandicoot', 'Spyro', 'Sonic Frontiers', 'Just Dance', "Tony Hawk's Pro Skater", 'Los Sims', 'Far Cry', 'Halo Infinite', 'Dishonored', 'BioShock',
];

/** Letras que hay que cambiar, quitar, poner o intercambiar para ir de `a` a `b`; más de `max` = no interesa. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

let catalog: { words: string[]; compact: string }[] | null = null;
const known = () => (catalog ??= [...(tracked as { games: string[] }).games, ...KNOWN].map((t) => {
  const words = matchWords(t);
  return { words, compact: words.join('') };
}));

/**
 * Lo escrito con las erratas corregidas según los juegos que conocemos («sequiro» → «sekiro», «hogwart legasy» → «hogwarts legacy»).
 * Todas las palabras tienen que encajar en un mismo título, con la misma inicial y un par de letras de diferencia como mucho. null si no hay nada que corregir.
 */
export function correctQuery(query: string): string | null {
  const q = matchWords(query);
  if (q.length === 0) return null;
  const joined = q.join('');
  let best: { text: string; cost: number } | null = null;
  for (const { words, compact } of known()) {
    if (words.length > 1 && q.length === 1 && compact === joined) return words.join(' '); // «eldenring»
    let cost = 0;
    const fixed: string[] = [];
    for (const w of q) {
      const max = w.length >= 6 ? 2 : w.length >= 4 ? 1 : 0;
      let hit: { word: string; cost: number } | null = words.includes(w) ? { word: w, cost: 0 } : null;
      if (!hit && max > 0 && !/^\d+$/.test(w)) {
        for (const x of words) {
          if (x[0] !== w[0] || x.length < 4) continue;
          const c = distance(w, x, max);
          if (c <= max && c < (hit?.cost ?? Infinity)) hit = { word: x, cost: c };
        }
      }
      if (!hit) { cost = Infinity; break; }
      cost += hit.cost;
      fixed.push(hit.word);
    }
    if (cost === 0) return null; // ya es un juego que conocemos
    if (cost < (best?.cost ?? Infinity)) best = { text: fixed.join(' '), cost };
  }
  return best?.text ?? null;
}
