import { normalizeTitle } from '../services/grouping';

/**
 * Fichas cuyo nombre no coincide con el de las tiendas (subtítulo añadido, edición que hoy es la que se vende o título en
 * español). Revisadas una a una con las tiendas reales: no se adivina por parecido, porque un «parecido» puede ser otro juego.
 */
const PAIRS: Array<[string, string]> = [
  ['The Witcher 3: Wild Hunt', 'The Witcher 3: Wild Hunt Remastered'],
  ['Sekiro: Shadows Die Twice', 'Sekiro: Shadows Die Twice GOTY Edition'],
  ['Skyrim', 'The Elder Scrolls V: Skyrim Special Edition'],
  ['Disco Elysium', 'Disco Elysium - The Final Cut'],
  ['Divinity: Original Sin 2', 'Divinity: Original Sin 2 - Definitive Edition'],
  ['Horizon Zero Dawn', 'Horizon Zero Dawn Complete Edition'],
  ['Tomb Raider', 'Tomb Raider GOTY'],
  ['Madden NFL 26', 'EA SPORTS Madden NFL 26'],
  ['Ghost of Tsushima', "Ghost of Tsushima DIRECTOR'S CUT"],
  ['The Last of Us Part I', 'The Last of Us Parte I'],
  ['The Last of Us Part II Remastered', 'The Last of Us Parte II Remastered'],
  ['Ratchet & Clank: Rift Apart', 'Ratchet & Clank: Una dimensión aparte'],
  ['Ghost Recon Breakpoint', "Tom Clancy's Ghost Recon Breakpoint"],
  ['The Division 2', "Tom Clancy's The Division 2"],
  ['LEGO Star Wars: The Skywalker Saga', 'LEGO Star Wars: The Skywalker Saga Galactic Edition'],
  ['Metal Gear Solid Delta: Snake Eater', 'Metal Gear Solid: Snake Eater'],
  ['Resident Evil 4 Remake', 'Resident Evil 4'],
  ['Dragon Quest XI S', 'DRAGON QUEST XI S: Ecos de un pasado perdido – Edición definitiva'],
  ['Diablo II: Resurrected', 'Diablo II: Resurrected – Infernal Edition'],
  ['Age of Empires IV', 'Age of Empires IV: Anniversary Edition'],
  ['Civilization VI', "Sid Meier's Civilization VI"],
  ['Overwatch 2', 'Overwatch'],
  ['Civilization VII', "Sid Meier's Civilization VII"],
  ['Death Stranding 2', 'DEATH STRANDING 2: ON THE BEACH'],
  ['Shadow of War', 'Middle-earth: Shadow of War Definitive Edition'],
  ['Dying Light 2', 'Dying Light 2 Stay Human: Reloaded Edition'],
  ['Pokemon Legends Z-A', 'Leyendas Pokémon: Z-A'],
  ['Spiritfarer', 'Spiritfarer: Farewell Edition'],
  ['INAZUMA ELEVEN: Victory Road', 'INAZUMA ELEVEN: Heroes Victory Road'],
  ['Magicraft', 'artesanía mágica Magicraft'],
  ["KovaaK's", "KovaaK's Tracking Trainer"],
];

const ALIASES = new Map(PAIRS.map(([from, to]) => [normalizeTitle(from), normalizeTitle(to)]));

/** Clave con la que las tiendas venden el juego de `key`, si sabemos que es otra. */
export const aliasFor = (key: string): string | undefined => ALIASES.get(key);
