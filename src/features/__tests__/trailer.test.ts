import { describe, it, expect } from 'vitest';
import { parseTrailer } from '../trailer';

const ok = (movies: unknown) => ({ '1': { success: true, data: { movies } } });

describe('parseTrailer', () => {
  it('formato actual de Steam: HLS del primer vídeo, https y póster', () => {
    const t = parseTrailer(ok([
      { name: ' Lanzamiento ', thumbnail: 'http://c/t.jpg', dash_h264: 'https://v/d.mpd', hls_h264: 'http://v/h.m3u8' },
      { name: 'Otro', hls_h264: 'https://v/o.m3u8' },
    ]), 1);
    expect(t).toEqual({ name: 'Lanzamiento', poster: 'https://c/t.jpg', src: 'https://v/h.m3u8', kind: 'hls' });
  });
  it('acepta el formato antiguo mp4/webm y salta películas sin vídeo', () => {
    expect(parseTrailer(ok([{ name: 'x' }, { mp4: { '480': 'https://v/4.mp4' } }]), '1')).toMatchObject({ src: 'https://v/4.mp4', kind: 'mp4', name: 'Tráiler', poster: null });
    expect(parseTrailer(ok([{ webm: { max: 'https://v/m.webm' } }]), 1)).toMatchObject({ kind: 'webm' });
  });
  it('null sin películas, sin éxito o con otra forma', () => {
    expect(parseTrailer(ok([]), 1)).toBeNull();
    expect(parseTrailer({ '1': { success: false } }, 1)).toBeNull();
    expect(parseTrailer(ok(undefined), 1)).toBeNull();
    expect(parseTrailer(null, 1)).toBeNull();
    expect(parseTrailer({ '2': {} }, 1)).toBeNull();
  });
});
