import paquet from '../package.json' with { type: 'json' };
import { expect, test } from './fixtures';
import { bords, contrastesInsuffisants, debordement, nombreDeLignes, textesSous12px } from './outils';
import { onglet, remplirParcours } from './remplir';

const REVISION = process.env.VITE_REVISION;

const TABS = ['Synthèse', 'Retraite', 'Saisie', 'Scénarios'] as const;

const ACTIONS = { Synthèse: 1, Retraite: 0, Saisie: 1, Scénarios: 0 } as const;

const TEXTE_SCENARIOS = [
  'Les scénarios sont rangés en groupes, selon ce que vous prévoyez. Ouvrez celui qui vous ressemble.',
  'Je reste toute ma vie là où je suis',
  'Si vous gardez le même logement toute votre vie, vaut-il mieux le louer ou l’acheter\u202f?',
  'Ce groupe est toujours proposé.',
  'Dans la Synthèse et la Retraite, ce groupe s’appelle «\u202fJe reste\u202f».',
  'Rester locataire',
  'Vous louez votre logement toute votre vie et vous n’achetez rien. Votre épargne est placée en bourse, sauf votre épargne de précaution.',
  'Acheter et y vivre',
  'Vous achetez votre logement dès maintenant et vous y vivez toute votre vie.',
  'Louer puis acheter',
  'Vous louez votre logement pendant quelques années. Vous en achetez ensuite un équivalent et vous y vivez toute votre vie.',
  'Locataire + bien locatif',
  'Vous louez votre logement toute votre vie. Dès maintenant, vous achetez un autre bien et vous le mettez en location.',
  'Investir avant d’habiter',
  'Vous louez votre logement et vous achetez un autre bien, que vous mettez en location. Plus tard, vous achetez un logement équivalent au vôtre et vous y vivez toute votre vie. Si vous avez saisi plusieurs biens locatifs, seul le premier est acheté.',
  'Résidence principale puis locatif',
  'Vous achetez votre logement dès maintenant et vous y vivez toute votre vie. Plus tard, vous achetez un autre bien et vous le mettez en location. Si vous avez saisi plusieurs biens locatifs, seul le premier est acheté.',
  'Je pars de ma ville, je reviens à la retraite',
  'Si vous partez vivre ailleurs jusqu’à la retraite, faut-il acheter votre logement avant de partir\u202f?',
  'Pour l’afficher\u202f: dans l’onglet Saisie, section Logement, répondez «\u202fOui\u202f» à «\u202fDépart prévu\u202f», puis indiquez l’âge, la ville et la surface.',
  'Dans la Synthèse et la Retraite, ce groupe s’appelle «\u202fJe pars, je reviens à la retraite\u202f».',
  'Rester locataire',
  'Vous n’achetez rien. Vous louez votre logement, puis un autre là-bas. À la retraite, vous revenez et vous louez un logement équivalent au premier.',
  'Acheter, louer mon logement, puis y revenir',
  'Vous achetez votre logement et vous y vivez jusqu’au départ. Vous le mettez ensuite en location et vous louez un logement là-bas. À la retraite, vous revenez vivre chez vous.',
  'Locataire + bien locatif',
  'Vous louez votre logement, puis un autre là-bas. À la retraite, vous revenez et vous louez un logement équivalent au premier. Dès maintenant, vous achetez un autre bien et vous le mettez en location.',
  'Je pars pour de bon',
  'Si vous partez vivre ailleurs sans revenir, faut-il acheter votre logement, puis le revendre ou le garder\u202f?',
  'Pour l’afficher\u202f: dans l’onglet Saisie, section Logement, répondez «\u202fOui\u202f» à «\u202fDépart prévu\u202f», puis indiquez l’âge, la ville et la surface.',
  'Rester locataire',
  'Vous n’achetez rien. Vous louez votre logement, puis un autre là-bas, où vous vivez ensuite toute votre vie.',
  'Acheter, revendre, racheter là-bas',
  'Vous achetez votre logement et vous y vivez jusqu’au départ. Vous le revendez alors et vous achetez un logement là-bas, où vous vivez ensuite toute votre vie.',
  'Acheter, garder et louer mon logement, acheter là-bas',
  'Vous achetez votre logement et vous y vivez jusqu’au départ. Vous le mettez alors en location et vous achetez un logement là-bas, où vous vivez ensuite toute votre vie.',
  'Plus-value',
  'Avez-vous intérêt à revendre votre logement pour en acheter un plus grand\u202f?',
  'Pour l’afficher\u202f: dans l’onglet Saisie, section Logement, répondez «\u202fOui\u202f» à «\u202fLogement plus grand prévu\u202f», puis indiquez l’âge et la surface.',
  'Rester locataire',
  'Vous n’achetez rien. Vous louez votre logement, puis un plus grand dans la même ville, où vous vivez ensuite toute votre vie.',
  'Acheter, revendre, racheter plus grand',
  'Vous achetez votre logement et vous y vivez quelques années. Vous le revendez ensuite, sans impôt sur la plus-value, et vous en achetez un plus grand, où vous vivez toute votre vie.',
  'Acheter, garder et louer mon logement, acheter plus grand',
  'Vous achetez votre logement et vous y vivez quelques années. Vous le mettez ensuite en location et vous en achetez un plus grand, où vous vivez toute votre vie.',
  'Ce que les scénarios ont en commun',
  'Tous les scénarios partent d’un point de départ commun\u202f: un budget mensuel, une épargne disponible et un logement occupé.',
  'Dans tous les scénarios, un budget est alloué pour toutes les dépenses relatives au logement et à l’épargne.',
  'Jusqu’à la retraite, le budget qui ne sert ni au logement ni aux biens loués est versé dans la partie épargne.',
  'Lire les résultats',
  'La Synthèse et la Retraite affichent un seul groupe à la fois.',
  'Ne comparez pas les montants de deux groupes\u202f: d’un groupe à l’autre, vous ne vivez pas dans les mêmes logements.',
  'Un scénario n’apparaît dans les résultats que si votre saisie le permet. La Synthèse indique pourquoi les autres sont écartés.',
];

test('ouvre la Synthèse après le parcours, avec la barre des quatre onglets', async ({ page }) => {
  await remplirParcours(page);
  const nav = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(nav.getByRole('button')).toHaveText([...TABS]);
  await expect(nav.getByRole('button', { name: 'Synthèse' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthèse');
});

for (const tab of TABS) {
  test(`affiche la version publiée en bas de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await remplirParcours(page);
    await onglet(page, tab).click();
    const pied = page.getByRole('contentinfo');
    await pied.scrollIntoViewIfNeeded();
    await expect(pied).toHaveText(`Version ${paquet.version}${REVISION ? ` (${REVISION.slice(0, 7)})` : ''}`);
    await expect(pied).toBeInViewport({ ratio: 1 });
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  });
}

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
  const groupes = page.getByRole('main').locator('details');
  await expect(groupes).toHaveCount(4);
  await expect(page.getByRole('main').locator('dl:visible')).toHaveCount(0);
  for (const groupe of await groupes.all()) {
    await expect(groupe.locator('summary p')).toBeVisible();
    await groupe.locator('summary').click();
    await expect(groupe.locator('dl')).toBeVisible();
  }
  await expect(page.getByRole('main').locator('p, h2, dt, dd')).toHaveText(TEXTE_SCENARIOS);
  const tailles = (selecteur: string) => page.locator(`main ${selecteur}`).evaluateAll((els) => [...new Set(els.map((e) => parseFloat(getComputedStyle(e).fontSize)))]);
  const [[groupe, ...autresGroupes], [scenario, ...autresScenarios]] = [await tailles('h2'), await tailles('dt')];
  expect([autresGroupes, autresScenarios]).toEqual([[], []]);
  expect(groupe! / scenario!).toBeGreaterThan(1.25);
  const largeur = page.viewportSize()!.width;
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  await page.setViewportSize({ width: largeur, height: 844 });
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
