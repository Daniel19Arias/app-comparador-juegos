import { describe, expect, it } from 'vitest';
import { dealFichaKey, dealGameKey, gameKeyer } from '../dealVariants';

/** Cuántos juegos distintos ve el agrupador en una lista de títulos. */
const games = (...titles: string[]) => {
  const keyOf = gameKeyer(titles);
  return new Set(titles.map(keyOf)).size;
};

// Títulos reales de la vista `featured_deals` (22-dic-2026) salvo los marcados como inventados.
describe('mismo juego: se juntan', () => {
  it.each([
    ['plataformas de Xbox', ['Battlefield™ 2042', 'Battlefield™ 2042 para Xbox One', 'Battlefield™ 2042 para Xbox One y Xbox Series X|S']],
    ['plataforma sin «para»', ['Green Hell', 'Green Hell Xbox Series X|S']],
    ['PS4 y PS5, con & normal y ancho', ["No Man's Sky", "No Man's Sky PS4 & PS5", "No Man's Sky PS4＆PS5"]],
    ['plataforma entre paréntesis', ['Chants of Sennaar', 'Chants of Sennaar (Windows)']],
    ['Next Gen Edition es la versión de Series X|S', ['Tropico 6', 'Tropico 6 - Next Gen Edition']],
    ['edición estándar', ['DOOM Eternal', 'DOOM Eternal Standard Edition', 'DOOM Eternal: Edición estándar']],
    ['ediciones con contenido', ["Assassin's Creed Valhalla", "Assassin's Creed Valhalla - Deluxe Edition", "Assassin's Creed Valhalla - Complete Edition"]],
    ['edición y plataforma a la vez', ['STAR WARS Jedi: Survivor™', 'STAR WARS Jedi: Survivor™ para Xbox One', 'STAR WARS Jedi: Survivor™ Edición Deluxe']],
    ['juego del año en dos idiomas', ['Sekiro™: Shadows Die Twice', 'Sekiro™: Shadows die twice - Edición Juego del Año', 'Sekiro Shadows Die Twice GOTY Edition']],
    ['edición con nombre propio tras un guion', ['RoboCop: Rogue City', 'RoboCop: Rogue City - Alex Murphy Edition']],
    ['edición de una palabra sin guion', ['Kingdom Come: Deliverance II', 'Kingdom Come: Deliverance II Royal Edition']],
    ['edición en español con nombre propio', ['NBA 2K27', 'NBA 2K27 Edición Vice City', 'NBA 2K27 Edición Estándar']],
  ])('%s', (_name, titles) => {
    expect(games(...titles)).toBe(1);
  });
});

describe('otro producto: NO se juntan', () => {
  it.each([
    ['secuela', ['Alan Wake', 'Alan Wake 2']],
    ['secuela con edición, sin el juego base de la secuela en la lista', ['Kingdom Come: Deliverance', 'Kingdom Come: Deliverance II Royal Edition']],
    ['DLC', ['Cyberpunk 2077', 'Cyberpunk 2077: Phantom Liberty']],
    ['pack de contenido', ['The Callisto Protocol™', 'The Callisto Protocol™ - Riot Bundle']],
    ['mejora de edición', ['Starfield', 'Starfield Digital Premium Edition Upgrade']],
    ['spin-off con edición', ['Far Cry', 'FAR CRY PRIMAL - APEX EDITION']],
    ['spin-off con edición sin guion (inventado)', ['Far Cry', 'Far Cry Primal Apex Edition']],
    ['mismo nombre, otro año', ['Resident Evil 4', 'Resident Evil 4 (2005)']],
    ['remake o remasterización', ['Mafia', 'Mafia: Definitive Edition']],
    ['versión mejorada vendida aparte', ['Grand Theft Auto V (Xbox One y Xbox Series X|S)', 'Grand Theft Auto V Enhanced (PC)']],
    ['versión VR', ['Green Hell', 'Green Hell VR']],
    ['«Extras Edition» no deja claro si lleva el juego', ['Dying Light 2 Stay Human: Reloaded Edition', 'Dying Light 2: Stay Human Digital Extras Edition']],
    ['dos juegos distintos con la misma edición', ["Assassin's Creed Valhalla - Deluxe Edition", "Assassin's Creed Origins - Deluxe Edition"]],
    ['«Ultimate» como nombre del juego', ['Le Mans', 'Le Mans Ultimate']],
  ])('%s', (_name, titles) => {
    expect(games(...titles)).toBe(titles.length);
  });

  it('«Gold» sin «Edition» es parte del título (inventado)', () => {
    expect(dealGameKey('Minas Gold')).toBe('minas gold');
  });
  it('una edición con nombre propio conserva su clave si el juego base no está en la lista', () => {
    expect(gameKeyer(['RoboCop: Rogue City - Alex Murphy Edition'])('RoboCop: Rogue City - Alex Murphy Edition')).toBe('robocop rogue city alex murphy edition');
  });
});

describe('dealFichaKey', () => {
  it('quita la plataforma y la edición estándar, pero conserva la edición (la ficha compara cada una)', () => {
    expect(dealFichaKey('Battlefield™ 2042 para Xbox One')).toBe('battlefield 2042');
    expect(dealFichaKey('The Elder Scrolls Online: Standard Edition')).toBe('the elder scrolls online');
    expect(dealFichaKey('CONTROL Ultimate Edition')).toBe('control ultimate edition');
    expect(dealFichaKey('FINAL FANTASY XV WINDOWS EDITION')).toBe('final fantasy xv windows edition');
  });
  it('nunca se queda vacío aunque el título sea solo una plataforma', () => {
    expect(dealFichaKey('PS5')).toBe('ps5');
  });
});
