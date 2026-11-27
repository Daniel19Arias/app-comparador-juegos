import { describe, it, expect } from 'vitest';
import { sizedImage } from '../imageSize';

describe('sizedImage', () => {
  it('reduce las portadas de Epic y Xbox', () => {
    expect(sizedImage('https://cdn1.epicgames.com/offer/a/b.jpg')).toBe('https://cdn1.epicgames.com/offer/a/b.jpg?w=640&resize=1&quality=medium');
    expect(sizedImage('https://store-images.s-microsoft.com/image/apps.1.jpg', 480)).toBe('https://store-images.s-microsoft.com/image/apps.1.jpg?w=480&q=80');
  });
  it('no toca URLs con parámetros, otros hosts, vacías o inválidas', () => {
    expect(sizedImage('https://cdn1.epicgames.com/x.jpg?h=1')).toBe('https://cdn1.epicgames.com/x.jpg?h=1');
    expect(sizedImage('https://images.gog-statics.com/x.png')).toBe('https://images.gog-statics.com/x.png');
    expect(sizedImage(undefined)).toBeUndefined();
    expect(sizedImage('no es url')).toBe('no es url');
  });
});
