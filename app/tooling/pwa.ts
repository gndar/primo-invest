import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { iconUrls } from './tokens';

export function serviceWorker(urls: readonly string[], contenusSansEmpreinte: readonly string[]): string {
  const version = createHash('sha256').update(JSON.stringify([urls, contenusSansEmpreinte])).digest('hex').slice(0, 12);
  return `const CACHE = 'primo-${version}';
const URLS = ${JSON.stringify(urls)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(URLS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/', { cacheName: CACHE, ignoreVary: true })));
    return;
  }
  event.respondWith(caches.match(request, { cacheName: CACHE, ignoreVary: true }).then((hit) => hit ?? fetch(request)));
});
`;
}

export function pwaPlugin(): Plugin {
  return {
    name: 'primo-pwa',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.startsWith('.vite/') && !f.startsWith('icons/') && f !== 'index.html');
      const urls = ['/', ...files.map((f) => `/${f}`), ...iconUrls()].sort();
      const contenus = ['index.html', 'manifest.webmanifest'].map((f) => {
        const asset = bundle[f];
        if (asset?.type !== 'asset') throw new Error(`tooling/pwa.ts : ${f} absent du bundle`);
        return asset.source.toString();
      });
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorker(urls, contenus) });
      },
    },
  };
}
