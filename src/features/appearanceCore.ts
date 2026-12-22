import type { StoreId } from '../stores/types';

export type SchemePref = 'system' | 'light' | 'dark';
export type AccentId = 'default' | 'blue' | 'green' | 'purple' | 'orange' | 'pink';
export type TopicId = 'accion' | 'rpg' | 'shooter' | 'estrategia' | 'deportes' | 'terror' | 'aventura' | 'indie' | 'simulacion' | 'lucha' | 'plataformas' | 'familiar';

export interface Appearance {
  scheme: SchemePref;
  accent: AccentId;
  /** Escala del tamaño de la interfaz en la web (1 = normal). */
  textScale: number;
  /** Tiendas que no se consultan nunca (siempre queda al menos una). */
  hiddenStores: StoreId[];
  /** Temas de Novedades: sin ninguno se muestra todo. */
  topics: TopicId[];
  /** Palabras propias para filtrar Novedades (separadas por comas). */
  words: string;
}

export const APPEARANCE_KEY = 'appearance.v1';
export const DEFAULT_APPEARANCE: Appearance = { scheme: 'system', accent: 'default', textScale: 1, hiddenStores: [], topics: [], words: '' };

export const TEXT_SCALES = [0.9, 1, 1.15, 1.3] as const;
export const ACCENTS: { id: AccentId; label: string; light: string; dark: string }[] = [
  { id: 'default', label: 'Predeterminado', light: '', dark: '' },
  { id: 'blue', label: 'Azul', light: '#0062CC', dark: '#4DA3FF' },
  { id: 'green', label: 'Verde', light: '#1E7D32', dark: '#4CD964' },
  { id: 'purple', label: 'Morado', light: '#6A3FC4', dark: '#B28DFF' },
  { id: 'orange', label: 'Naranja', light: '#B85300', dark: '#FF9F40' },
  { id: 'pink', label: 'Rosa', light: '#C2185B', dark: '#FF6FA5' },
];

export function accentColor(id: AccentId, isDark: boolean): string | null {
  const a = ACCENTS.find((x) => x.id === id);
  if (!a || id === 'default') return null;
  return isDark ? a.dark : a.light;
}

export const TOPICS: { id: TopicId; label: string; words: string[] }[] = [
  { id: 'accion', label: 'Acción', words: ['action', 'accion', 'assassin', 'devil may cry', 'god of war', 'batman', 'spider-man', 'spiderman', 'hitman', 'metal gear', 'ninja', 'hack and slash', 'beat em up', 'mad max', 'elden ring', 'dark souls', 'sekiro', 'armored core', 'bloodborne', 'nioh', 'lies of p'] },
  { id: 'rpg', label: 'RPG', words: ['rpg', 'final fantasy', 'witcher', 'elder scrolls', 'skyrim', 'baldur', 'dragon age', 'mass effect', 'persona', 'dragon quest', 'pokemon', 'fallout', 'cyberpunk', 'diablo', 'path of exile', 'divinity', 'pillars of eternity', 'monster hunter', 'xenoblade', 'fire emblem', 'kingdom come', 'elden ring', 'dark souls', 'yakuza', 'like a dragon', 'tales of'] },
  { id: 'shooter', label: 'Shooters', words: ['call of duty', 'battlefield', 'doom', 'halo', 'counter-strike', 'counter strike', 'apex', 'overwatch', 'valorant', 'borderlands', 'far cry', 'rainbow six', 'destiny', 'titanfall', 'wolfenstein', 'bioshock', 'shooter', 'sniper', 'warzone', 'helldivers', 'splatoon', 'fps'] },
  { id: 'estrategia', label: 'Estrategia', words: ['civilization', 'total war', 'age of empires', 'xcom', 'stellaris', 'crusader kings', 'europa universalis', 'starcraft', 'command & conquer', 'command and conquer', 'warhammer', 'anno', 'frostpunk', 'strategy', 'estrategia', 'tactics', 'advance wars', 'northgard', 'humankind', 'tower defense'] },
  { id: 'deportes', label: 'Deportes y carreras', words: ['fifa', 'ea sports', 'fc 2', 'madden', 'nba 2k', 'nhl', 'pga', 'wwe', 'ufc', 'f1', 'forza', 'gran turismo', 'need for speed', 'mario kart', 'dirt', 'wrc', 'rocket league', 'football manager', 'pes', 'efootball', 'tennis', 'golf', 'racing', 'rally', 'moto', 'skate'] },
  { id: 'terror', label: 'Terror', words: ['resident evil', 'silent hill', 'dead space', 'outlast', 'alien', 'horror', 'terror', 'amnesia', 'phasmophobia', 'five nights', 'evil within', 'alan wake', 'dying light', 'dead by daylight', 'until dawn', 'layers of fear', 'little nightmares', 'fatal frame', 'the callisto'] },
  { id: 'aventura', label: 'Aventura', words: ['zelda', 'uncharted', 'tomb raider', 'the last of us', 'red dead', 'gta', 'grand theft auto', 'life is strange', 'detroit', 'telltale', 'adventure', 'aventura', 'ghost of', 'horizon', 'it takes two', 'journey', 'firewatch', 'kingdom hearts', 'death stranding', 'hogwarts', 'indiana jones', 'star wars jedi', 'sea of thieves'] },
  { id: 'indie', label: 'Indie y roguelike', words: ['roguelike', 'roguelite', 'rogue', 'hades', 'dead cells', 'slay the spire', 'isaac', 'risk of rain', 'balatro', 'vampire survivors', 'silksong', 'hollow knight', 'celeste', 'stardew', 'terraria', 'cuphead', 'undertale', 'hotline miami', 'enter the gungeon', 'returnal', 'darkest dungeon', 'cult of the lamb', 'spelunky', 'noita', 'inscryption', 'indie', 'pixel', 'ori and', 'shovel knight'] },
  { id: 'simulacion', label: 'Simulación y gestión', words: ['simulator', 'simulador', 'sims', 'cities', 'farming', 'planet coaster', 'planet zoo', 'euro truck', 'flight simulator', 'cities skylines', 'two point', 'house flipper', 'powerwash', 'cooking', 'tycoon', 'manager', 'railway', 'factorio', 'satisfactory', 'rimworld', 'animal crossing', 'minecraft', 'lego'] },
  { id: 'lucha', label: 'Lucha', words: ['street fighter', 'tekken', 'mortal kombat', 'super smash', 'guilty gear', 'soulcalibur', 'dragon ball', 'fighterz', 'virtua fighter', 'brawl', 'fighting', 'injustice', 'king of fighters', 'granblue', 'under night', 'blazblue', 'marvel vs'] },
  { id: 'plataformas', label: 'Plataformas y puzles', words: ['mario', 'sonic', 'crash bandicoot', 'rayman', 'donkey kong', 'kirby', 'ratchet', 'platformer', 'plataformas', 'puzzle', 'portal', 'tetris', 'talos', 'witness', 'unravel', 'little big planet', 'metroid', 'spyro', 'astro bot', 'hollow knight', 'celeste', 'the room', 'baba is you'] },
  { id: 'familiar', label: 'Familiar y cooperativo', words: ['party', 'co-op', 'coop', 'it takes two', 'overcooked', 'mario party', 'jackbox', 'fall guys', 'among us', 'unravel two', 'lego', 'paw patrol', 'disney', 'pokemon', 'kirby', 'animal crossing', 'just dance', 'luigi', 'yoshi', 'peppa', 'minions'] },
];

const SCHEMES: SchemePref[] = ['system', 'light', 'dark'];
const STORE_IDS: StoreId[] = ['steam', 'epic', 'gog', 'xbox', 'playstation', 'nintendo'];

export function parseAppearance(raw: unknown): Appearance {
  try {
    const o = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!o || typeof o !== 'object') return DEFAULT_APPEARANCE;
    const r = o as Record<string, unknown>;
    const hidden = Array.isArray(r.hiddenStores) ? (r.hiddenStores as unknown[]).filter((x): x is StoreId => STORE_IDS.includes(x as StoreId)) : [];
    return {
      scheme: SCHEMES.includes(r.scheme as SchemePref) ? (r.scheme as SchemePref) : 'system',
      accent: ACCENTS.some((a) => a.id === r.accent) ? (r.accent as AccentId) : 'default',
      textScale: (TEXT_SCALES as readonly unknown[]).includes(r.textScale) ? (r.textScale as number) : 1,
      // Nunca se ocultan todas: si alguien lo intenta, se ignora.
      hiddenStores: hidden.length >= STORE_IDS.length ? [] : [...new Set(hidden)],
      topics: Array.isArray(r.topics) ? (r.topics as unknown[]).filter((x): x is TopicId => TOPICS.some((t) => t.id === x)) : [],
      words: typeof r.words === 'string' ? r.words.slice(0, 120) : '',
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Palabras que filtran Novedades: las de los temas elegidos y las propias. Vacío = sin filtro. */
export function topicWords(a: Pick<Appearance, 'topics' | 'words'>): string[] {
  const own = a.words.split(',').map((w) => norm(w.trim())).filter((w) => w.length >= 2);
  const fromTopics = TOPICS.filter((t) => a.topics.includes(t.id)).flatMap((t) => t.words.map(norm));
  return [...fromTopics, ...own];
}

/** El filtro mira el título (y alias): no hay datos de género fiables en las tiendas. */
export function matchesTopics(texts: string[], words: string[]): boolean {
  if (words.length === 0) return true;
  const hay = texts.map(norm);
  return words.some((w) => hay.some((t) => t.includes(w)));
}
