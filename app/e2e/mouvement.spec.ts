import { expect, test } from './fixtures';

const tabTransition = async (page: import('@playwright/test').Page) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quitter le parcours' }).click();
  const tab = page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: 'Retraite' });
  return tab.evaluate((el) => getComputedStyle(el).transitionDuration);
};

test('coupe les transitions quand le mouvement est réduit @reduce', async ({ page }) => {
  expect(await tabTransition(page)).toBe('0s');
});

test('anime les transitions avec les durées des tokens', async ({ page }) => {
  expect(await tabTransition(page)).toBe('0.12s');
});
