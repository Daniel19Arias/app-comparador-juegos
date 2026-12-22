import { describe, it, expect } from 'vitest';
import { gameUrl, shareText, appShareText, appShareMessage, PUBLIC_BASE_URL } from '../share';

describe('compartir', () => {
  it('arma el enlace directo y codifica la clave', () => {
    expect(gameUrl('hades')).toBe(`${PUBLIC_BASE_URL}/juego/hades`);
    expect(gameUrl('the witcher 3', 'http://localhost:4173/')).toBe('http://localhost:4173/juego/the%20witcher%203');
  });
  it('el texto lleva precio y tienda si los hay', () => {
    expect(shareText('Hades', '12,49 €', 'GOG')).toBe('Hades: 12,49 € en GOG');
    expect(shareText('Hades', null, null)).toBe('Hades');
  });

  it('el texto de invitación a la app nombra la app y no lleva enlace propio', () => {
    expect(appShareText()).toContain('Gangazo');
    expect(appShareText()).not.toContain('http');
  });

  it('el mensaje de la app lleva la web y la página de instalación', () => {
    const m = appShareMessage();
    expect(m).toContain(PUBLIC_BASE_URL);
    expect(m).toContain(`${PUBLIC_BASE_URL}/instalar`);
  });
});
