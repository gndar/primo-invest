import { expect, test } from './fixtures';
import { bords, contrastesInsuffisants, debordement, nombreDeLignes, textesSous12px } from './outils';
import { onglet, remplirParcours } from './remplir';

const TABS = ['Synthèse', 'Retraite', 'Saisie', 'Scénarios'] as const;

const ACTIONS = { Synthèse: 1, Retraite: 0, Saisie: 1, Scénarios: 0 } as const;

const TEXTE_SCENARIOS = [
  'Tous les scénarios partent d’un point de départ commun\u202f: un budget mensuel, une épargne disponible et un logement occupé.',
  'Dans tous les scénarios, un budget est alloué pour toutes les dépenses relatives au logement et à l’épargne.',
  'Jusqu’à la retraite, le budget qui ne sert ni au logement ni aux biens loués est versé dans la partie épargne.',
  'Différents scénarios sont ensuite étudiés en fonction de ce qui est rempli dans l’onglet Saisie\u202f:',
  'Rester locataire',
  'Vous n’achetez jamais et investissez en bourse votre épargne, hors épargne de précaution.',
  'Acheter et y vivre',
  'Vous achetez votre logement dès maintenant et vous le gardez toute votre vie.',
  'Louer puis acheter',
  'Vous restez locataire quelques années, puis vous achetez votre logement.',
  'Locataire + bien locatif',
  'Vous restez locataire et achetez un bien pour le mettre en location.',
  'Investir avant d’habiter',
  'Vous achetez d’abord un bien à louer, puis votre résidence principale.',
  'Résidence principale puis locatif',
  'Vous achetez d’abord votre logement, puis un bien à louer.',
  'Acheter, louer mon logement, puis y revenir',
  'Vous achetez votre logement. Pendant votre départ, vous le mettez en location et vous louez un autre logement. À la retraite, vous revenez chez vous.',
  'Acheter, revendre, racheter là-bas',
  'Vous achetez votre logement. L’année de votre départ, vous le revendez et vous en achetez un autre là-bas, où vous vivez ensuite, retraite comprise.',
  'Acheter, garder et louer mon logement, acheter là-bas',
  'Vous achetez votre logement. L’année de votre départ, vous le mettez en location et vous en achetez un autre là-bas, où vous vivez ensuite, retraite comprise.',
  'Acheter, revendre, racheter plus grand',
  'Vous achetez votre logement. L’année du déménagement, vous le revendez sans impôt sur la plus-value et vous en achetez un plus grand, où vous vivez ensuite, retraite comprise.',
  'Acheter, garder et louer mon logement, acheter plus grand',
  'Vous achetez votre logement. L’année du déménagement, vous le mettez en location et vous en achetez un plus grand, où vous vivez ensuite, retraite comprise.',
  'Un scénario n’apparaît dans les résultats que si votre saisie le permet.',
  'La Synthèse indique pourquoi les autres sont écartés.',
];

test('ouvre la Synthèse après le parcours, avec la barre des quatre onglets', async ({ page }) => {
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

for (const tab of TABS) {
  test(`montre le logo Primo Invest dans l’en-tête de l’onglet ${tab} et ouvre la Synthèse quand on le touche @largeurs`, async ({ page }) => {
    await remplirParcours(page);
    await onglet(page, tab).click();
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight }));
    const logo = page.getByRole('main').getByRole('button', { name: 'Primo Invest\u202f: ouvrir la Synthèse' });
    await expect(logo).toHaveText('Primo Invest');
    await expect(logo.locator('svg, img')).toHaveCount(0);
    const boite = await logo.boundingBox();
    expect(Math.min(boite?.width ?? 0, boite?.height ?? 0)).toBeGreaterThanOrEqual(44);
    const titre = page.getByRole('heading', { level: 1 });
    await expect(titre).toHaveText(tab);
    expect(await titre.evaluate((e) => e.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
    await logo.click();
    await expect(onglet(page, 'Synthèse')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthèse');
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
}

for (const tab of TABS) {
  test(`tient l’en-tête de l’onglet ${tab} sur une ligne, dès 320px @largeurs`, async ({ page }) => {
    await remplirParcours(page);
    await onglet(page, tab).click();
    await page.evaluate(() => document.fonts.ready);
    const entete = page.locator('main header');
    const visibles = entete.locator('> button, > fieldset');
    await expect(visibles).toHaveCount(ACTIONS[tab] + 1);
    for (const largeur of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width: largeur, height: 844 });
      expect(await visibles.evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => `${e.textContent}\u202f: ${e.scrollWidth}px pour ${e.clientWidth}px`)), `textes coupés à ${largeur}px`).toEqual([]);
      const [logo, ...actions] = await bords(visibles);
      for (const a of actions) {
        expect(a.left).toBeGreaterThanOrEqual(logo!.right);
        expect((a.top + a.bottom) / 2).toBeCloseTo((logo!.top + logo!.bottom) / 2, 0);
      }
      const [cadre] = await bords(entete);
      expect(cadre!.bottom - cadre!.top).toBe(44);
      for (const e of [logo, ...actions]) expect(e!.right).toBeLessThanOrEqual(cadre!.right);
      expect(cadre!.right).toBeLessThanOrEqual(largeur);
      expect(await nombreDeLignes(visibles.first())).toBe(1);
    }
  });
}

test('garde à 320px de la place pour des textes plus larges dans l’en-tête de la Synthèse @largeurs', async ({ page }) => {
  await remplirParcours(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.evaluate(() => (document.documentElement.style.letterSpacing = '0.5px'));
  const unite = page.getByRole('group', { name: 'Unité' });
  await expect(unite).toHaveCSS('letter-spacing', '0.5px');
  const { visible, contenu } = await unite.evaluate((e) => ({ visible: e.clientWidth, contenu: e.scrollWidth }));
  expect(contenu).toBeLessThanOrEqual(visible);
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
});

test('ne déborde pas en largeur et garde la barre en bas de l’écran @largeurs', async ({ page }) => {
  await remplirParcours(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const nav = await page.getByRole('navigation', { name: 'Navigation principale' }).boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(nav).not.toBeNull();
  expect(Math.round((nav?.y ?? 0) + (nav?.height ?? 0))).toBe(height);
});

test('explique les scénarios sans dépendre de la saisie @largeurs', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quitter le parcours' }).click();
  await onglet(page, 'Scénarios').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Scénarios');
  await expect(page.getByRole('main').locator('p, dt, dd')).toHaveText(TEXTE_SCENARIOS);
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  const libelles = page.getByRole('navigation', { name: 'Navigation principale' }).locator('button span');
  expect(await libelles.evaluateAll((els) => els.filter((e) => e.getClientRects().length > 1 || e.scrollWidth > e.parentElement!.clientWidth).map((e) => e.textContent))).toEqual([]);
  expect(await textesSous12px(page)).toBe(0);
  expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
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
