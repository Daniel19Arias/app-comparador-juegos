import type { StoreId } from '../stores/types';

export type SchemePref = 'system' | 'light' | 'dark';
export type AccentId = 'default' | 'blue' | 'green' | 'purple' | 'orange' | 'pink';
export type TopicId = 'fromsoftware' | 'roguelike';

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
  { id: 'orange', label: 'Naranja', light: '#C45A00', dark: '#FF9F40' },
  { id: 'pink', label: 'Rosa', light: '#C2185B', dark: '#FF6FA5' },
];

export function accentColor(id: AccentId, isDark: boolean): string | null {
  const a = ACCENTS.find((x) => x.id === id);
  if (!a || id === 'default') return null;
  return isDark ? a.dark : a.light;
}

export const TOPICS: { id: TopicId; label: string; words: string[] }[] = [
  { id: 'fromsoftware', label: 'FromSoftware', words: ['elden ring', 'dark souls', 'sekiro', 'armored core', 'bloodborne', "demon's souls", 'demons souls', 'nightreign', 'duskbloods', 'lies of p'] },
  { id: 'roguelike', label: 'Roguelike', words: ['roguelike', 'roguelite', 'rogue', 'hades', 'dead cells', 'slay the spire', 'isaac', 'risk of rain', 'balatro', 'vampire survivors', 'hollow knight silksong', 'enter the gungeon', 'returnal', 'darkest dungeon', 'cult of the lamb', 'spelunky', 'noita'] },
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
