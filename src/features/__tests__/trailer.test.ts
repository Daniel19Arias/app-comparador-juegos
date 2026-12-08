import { describe, it, expect } from 'vitest';
import { parseTrailer } from '../trailer';

const ok = (movies: unknown) => ({ '1': { success: true, data: { movies } } });

describe('parseTrailer', () => {
  it('toma el primero, prefiere mp4 480 y fuerza https', () => {
    const t = parseTrailer(ok([{ name: ' Lanzamiento ', thumbnail: 'http://c/t.jpg', mp4: { '480': 'http://v/480.mp4', max: 'http://v/max.mp4' }, webm: { '480': 'http://v/480.webm' } }]), 1);
    expect(t).toEqual({ name: 'Lanzamiento', poster: 'https://c/t.jpg', src: 'https://v/480.mp4', type: 'video/mp4' });
  });
  it('cae a webm y salta películas sin vídeo', () => {
    const t = parseTrailer(ok([{ name: 'x' }, { webm: { max: 'https://v/m.webm' } }]), '1');
    expect(t).toMatchObject({ src: 'https://v/m.webm', type: 'video/webm', name: 'Tráiler', poster: null });
  });
  it('null sin películas, sin éxito o con otra forma', () => {
    expect(parseTrailer(ok([]), 1)).toBeNull();
    expect(parseTrailer({ '1': { success: false } }, 1)).toBeNull();
    expect(parseTrailer(ok(undefined), 1)).toBeNull();
    expect(parseTrailer(null, 1)).toBeNull();
    expect(parseTrailer({ '2': {} }, 1)).toBeNull();
  });
});
