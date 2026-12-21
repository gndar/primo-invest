import { test as base, expect } from '@playwright/test';
import { textesHorsColonne } from './outils';

export const FROZEN_NOW = new Date('2027-01-15T09:00:00+01:00');

export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text());
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.clock.install({ time: FROZEN_NOW });
      await use(errors);
      if (!page.isClosed()) expect(await textesHorsColonne(page), 'textes sans colonne, coupés sur plusieurs lignes').toEqual([]);
      expect(errors, 'erreurs console').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
