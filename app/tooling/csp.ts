import type { Plugin } from 'vite';

const POLITIQUE = {
  'default-src': "'self'",
  'base-uri': "'none'",
  'form-action': "'none'",
  'object-src': "'none'",
};

export function cspPlugin(): Plugin {
  const content = Object.entries(POLITIQUE)
    .map(([directive, source]) => `${directive} ${source}`)
    .join('; ');
  return {
    name: 'primo-csp',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }],
    },
  };
}
