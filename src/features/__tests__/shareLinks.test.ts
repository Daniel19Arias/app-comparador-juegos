import { afterEach, describe, expect, it } from 'vitest';
import { madrid } from './_madrid';
import { freeShareParts, gameShareParts, shareMessage, telegramChannelUrl, telegramShareUrl, whatsappUrl } from '../shareLinks';

const at = (y: number, m: number, d: number, h = 0) => madrid(y, m - 1, d, h);

describe('enlaces de compartir', () => {
  it('WhatsApp y Telegram codifican el texto', () => {
    expect(whatsappUrl('Hola & adiós')).toBe('https://wa.me/?text=Hola%20%26%20adi%C3%B3s');
    const t = telegramShareUrl('https://x.test/a b', 'Gratis hoy');
    expect(t).toBe('https://t.me/share/url?url=https%3A%2F%2Fx.test%2Fa%20b&text=Gratis%20hoy');
  });
  it('juego: precio y tienda solo si existen', () => {
    expect(gameShareParts('Hades', '12,49 €', 'gog', 'hades', 'https://g.test')).toEqual({ text: 'Hades: 12,49 € en GOG. Compara su precio en 6 tiendas con Gangazo.', url: 'https://g.test/juego/hades' });
    expect(gameShareParts('Hades', null, null, 'hades', 'https://g.test').text).toBe('Hades. Compara su precio en 6 tiendas con Gangazo.');
  });
  it('gratis: con fecha real o sin ella, nunca inventada', () => {
    const now = at(2026, 12, 22, 9);
    expect(freeShareParts('Demonic Mahjong', 'epic', at(2026, 12, 22, 17), now, 'https://g.test/')).toEqual({ text: 'Demonic Mahjong está GRATIS en Epic Games. Termina hoy a las 17:00. Más juegos gratis en Gangazo.', url: 'https://g.test/gratis' });
    expect(freeShareParts('X', 'epic', null, now, 'https://g.test').text).toBe('X está GRATIS en Epic Games. Más juegos gratis en Gangazo.');
    expect(freeShareParts('X', 'epic', null, now, 'https://g.test', { regularPrice: 16.99, currency: 'EUR' }).text).toContain('(antes 16,99');
    expect(freeShareParts('X', 'epic', null, now, 'https://g.test', { regularPrice: null, currency: null }).text).not.toContain('antes');
    expect(shareMessage({ text: 'a', url: 'b' })).toBe('a\nb');
  });
});

describe('canal de Telegram de Gangazo', () => {
  const prev = process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL;
  afterEach(() => { if (prev === undefined) delete process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL; else process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL = prev; });
  it('sin configurar no hay enlace; solo se acepta https://t.me/…', () => {
    delete process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL;
    expect(telegramChannelUrl()).toBeNull();
    process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL = 'http://evil.test/x';
    expect(telegramChannelUrl()).toBeNull();
    process.env.EXPO_PUBLIC_TELEGRAM_CHANNEL = 'https://t.me/gangazo';
    expect(telegramChannelUrl()).toBe('https://t.me/gangazo');
  });
});
