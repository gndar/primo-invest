import { expect, test } from './fixtures';
import { animationsFinies } from './outils';
import { remplirParcours } from './remplir';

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

test.describe('appui pendant l’ouverture d’une feuille', () => {
  test.use({ hasTouch: true });

  for (const pointeur of ['la souris', 'le doigt'] as const) {
    test(`choisit le profil visé avec ${pointeur} même si la feuille monte encore`, async ({ page }) => {
      await remplirParcours(page);
      await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
      const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
      const glissement = await feuille.evaluateHandle((d) => {
        const a = d.getAnimations()[0]!;
        a.playbackRate = 0.1;
        a.currentTime = 120;
        return a;
      });
      const profil = feuille.getByRole('radio', { name: 'Pessimiste' });
      const { x, y, width, height } = (await profil.boundingBox())!;
      const point = { x: x + width / 2, y: y + height / 2 };
      const cdp = await page.context().newCDPSession(page);
      if (pointeur === 'le doigt') await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      else {
        await page.mouse.move(point.x, point.y);
        await page.mouse.down();
      }
      await expect.poll(() => glissement.evaluate((a) => a.playState === 'paused' || Number(a.currentTime) > 240)).toBe(true);
      if (pointeur === 'le doigt') await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      else await page.mouse.up();
      await expect(profil).toBeChecked();
      await animationsFinies(page);
      expect(await feuille.evaluate((d) => Math.round(d.getBoundingClientRect().bottom - window.innerHeight))).toBe(0);
    });
  }

  test('finit d’ouvrir la feuille après un appui à deux doigts', async ({ page }) => {
    await remplirParcours(page);
    await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
    const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
    const glissement = await feuille.evaluateHandle((d) => {
      const a = d.getAnimations()[0]!;
      a.playbackRate = 0.1;
      a.currentTime = 120;
      return a;
    });
    const { x, y } = (await feuille.getByRole('heading', { level: 2 }).boundingBox())!;
    const doigts = [
      { x: x + 10, y: y + 10, id: 1 },
      { x: x + 80, y: y + 10, id: 2 },
    ];
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: doigts.slice(0, 1) });
    await expect.poll(() => glissement.evaluate((a) => a.playState)).toBe('paused');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: doigts });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => glissement.evaluate((a) => a.playState)).toBe('finished');
    expect(await feuille.evaluate((d) => Math.round(d.getBoundingClientRect().bottom - window.innerHeight))).toBe(0);
  });
});
