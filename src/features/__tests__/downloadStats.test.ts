import { describe, expect, it } from 'vitest';
import { APK_URL, IPA_URL } from '../install';
import { downloadLine, parseDownloadStats } from '../downloadStats';
import { outboundName } from '../track';

const c = { today: 1, week: 4, total: 9 };

describe('contador de descargas', () => {
  it('los botones de descarga se cuentan aparte del resto de GitHub', () => {
    expect(outboundName(IPA_URL)).toBe('download_ios');
    expect(outboundName(APK_URL)).toBe('download_android');
    expect(outboundName('https://github.com/x/y')).toBe('out_github');
    expect(outboundName('https://example.org/Gangazo-iPhone.ipa')).toBe('out_otro');
  });
  it('sin permiso (null) o con un formato raro no hay contador', () => {
    expect(parseDownloadStats(null)).toBeNull();
    expect(parseDownloadStats({ ios: c })).toBeNull();
    expect(parseDownloadStats({ ios: c, android: { ...c, total: '9' } })).toBeNull();
    expect(parseDownloadStats({ ios: c, android: c })).toEqual({ ios: c, android: c });
  });
  it('texto de cada fila', () => expect(downloadLine(c)).toBe('Hoy 1 · 7 días 4 · Total 9'));
});
