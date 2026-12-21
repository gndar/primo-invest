import { describe, expect, it } from 'vitest';
import { serviceWorker } from '../tooling/pwa';

const cache = (source: string) => /const CACHE = '([^']+)'/.exec(source)?.[1];

describe('service worker', () => {
  const urls = ['/', '/assets/index-abc.js'];

  it('garde le même cache pour un build identique', () => {
    expect(cache(serviceWorker(urls, ['<html>a</html>']))).toBe(cache(serviceWorker(urls, ['<html>a</html>'])));
  });

  it('change de cache quand seule la page change', () => {
    expect(cache(serviceWorker(urls, ['<html>a</html>']))).not.toBe(cache(serviceWorker(urls, ['<html>b</html>'])));
  });
});
