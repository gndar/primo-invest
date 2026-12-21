import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Browser } from '@playwright/test';
import type { Plugin } from 'vite';
import { type PngIcon, pngIcons } from './tokens';

const launchBrowser = async (): Promise<Browser> => (await import('@playwright/test')).chromium.launch();

async function renderIcon(browser: Browser, { size, svg }: PngIcon): Promise<Buffer> {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  try {
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    return await page.screenshot();
  } finally {
    await page.close();
  }
}

export function iconsPlugin(): Plugin {
  let build = false;
  let outDir = 'dist';
  return {
    name: 'primo-icons',
    configResolved(config) {
      build = config.command === 'build';
      outDir = resolve(config.root, config.build.outDir);
    },
    writeBundle: {
      sequential: true,
      async handler() {
        if (!build) return;
        const dir = resolve(outDir, 'icons');
        mkdirSync(dir, { recursive: true });
        const browser = await launchBrowser();
        try {
          for (const icon of pngIcons()) writeFileSync(resolve(dir, icon.file), await renderIcon(browser, icon));
        } finally {
          await browser.close();
        }
      },
    },
    configureServer(server) {
      let browser: Promise<Browser> | undefined;
      const cache = new Map<string, Promise<Buffer>>();
      server.httpServer?.on('close', () => void browser?.then((b) => b.close()));
      server.middlewares.use((req, res, next) => {
        const file = /^\/icons\/([^/?]+\.png)(\?|$)/.exec(req.url ?? '')?.[1];
        const icon = pngIcons().find((i) => i.file === file);
        if (!icon) return next();
        browser ??= launchBrowser();
        const png = cache.get(icon.file) ?? browser.then((b) => renderIcon(b, icon));
        cache.set(icon.file, png);
        png.then((body) => {
          res.setHeader('Content-Type', 'image/png');
          res.end(body);
        }, next);
      });
    },
  };
}
