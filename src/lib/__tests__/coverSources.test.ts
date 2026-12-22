import { describe, expect, it } from 'vitest';
import { coverSources } from '../imageSize';

const HASH = 'a'.repeat(64);

describe('coverSources', () => {
  it('pide la variante reducida y deja la original como respaldo', () => {
    expect(coverSources('https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg', 'sm')).toEqual([
      'https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header_292x136.jpg',
      'https://cdn.cloudflare.steamstatic.com/steam/apps/1145360/header.jpg',
    ]);
    expect(coverSources(`https://images.gog-statics.com/${HASH}.png`, 'md')).toEqual([
      `https://images.gog-statics.com/${HASH}_product_card_v2_mobile_slider_639.jpg`,
      `https://images.gog-statics.com/${HASH}.png`,
    ]);
    expect(coverSources('https://image.api.playstation.com/vulcan/ap/rnd/1/2/x.png', 'sm')[0]).toBe('https://image.api.playstation.com/vulcan/ap/rnd/1/2/x.png?w=256&thumb=false');
  });

  it('cambia el tamaño de las portadas que ya venían con parámetros (Xbox y Epic guardadas por la ingesta)', () => {
    expect(coverSources('https://store-images.s-microsoft.com/image/apps.1?w=640&q=80', 'sm')).toEqual([
      'https://store-images.s-microsoft.com/image/apps.1?w=256&q=80',
      'https://store-images.s-microsoft.com/image/apps.1?w=640&q=80',
    ]);
    // Epic a 640 ya es lo que se pide para una tarjeta: una sola dirección, sin repetir petición.
    expect(coverSources('https://cdn1.epicgames.com/offer/a.jpg?w=640&resize=1&quality=medium', 'md')).toHaveLength(1);
  });

  it('en Steam a tamaño de tarjeta basta la cabecera normal', () => {
    expect(coverSources('https://cdn.cloudflare.steamstatic.com/steam/apps/620/header.jpg', 'md')).toHaveLength(1);
  });

  it('no inventa variantes: rutas con hash de Steam, imágenes de GOG ya reducidas, otros hosts y textos que no son URL', () => {
    for (const u of [
      'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4321/abc/header.jpg?t=1',
      `https://images.gog-statics.com/${HASH}_product_tile_256.webp`,
      'https://www.nintendo.com/eu/media/images/x_image500w.jpg',
      'https://steamstatic.com.malo.example/steam/apps/1/header.jpg',
      'no es url',
    ]) expect(coverSources(u, 'sm')).toEqual([u]);
  });
});
