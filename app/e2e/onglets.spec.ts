import { expect, test } from './fixtures';
import { remplirParcours } from './remplir';

const TABS = ['Synthèse', 'Retraite', 'Saisie'] as const;

test('ouvre la Synthèse après le parcours, avec la barre des trois onglets', async ({ page }) => {
  await remplirParcours(page);
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(nav.getByRole('button')).toHaveText([...TABS]);
  await expect(nav.getByRole('button', { name: 'Synthèse' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthèse');
});

for (const tab of TABS) {
  test(`affiche l’onglet ${tab} quand on le touche`, async ({ page }) => {
    await remplirParcours(page);
    const nav = page.getByRole('navigation', { name: 'Navigation principale' });
    await nav.getByRole('button', { name: tab }).click();
    await expect(nav.getByRole('button', { name: tab })).toHaveAttribute('aria-current', 'page');
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tab);
  });
}

test('ne déborde pas en largeur et garde la barre en bas de l’écran @largeurs', async ({ page }) => {
  await remplirParcours(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const nav = await page.getByRole('navigation', { name: 'Navigation principale' }).boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(nav).not.toBeNull();
  expect(Math.round((nav?.y ?? 0) + (nav?.height ?? 0))).toBe(height);
});

test('affiche le texte en Inter sur fond sombre', async ({ page }) => {
  await remplirParcours(page);
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("16px 'Inter Variable'"))).toBe(true);
  const style = await page.evaluate(() => {
    const s = getComputedStyle(document.body);
    return { family: s.fontFamily, background: getComputedStyle(document.documentElement).backgroundColor };
  });
  expect(style.family).toContain('Inter Variable');
  expect(style.background).toBe('rgb(0, 0, 0)');
});
