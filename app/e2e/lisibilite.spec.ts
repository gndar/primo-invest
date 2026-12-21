import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { contrastesInsuffisants, debordement, textesSous12px } from './outils';
import { onglet, ouvrirOnglet, remplirParcours, section } from './remplir';

const region = (page: Page, nom: string) => page.getByRole('region', { name: nom, exact: true });
const nonProposes = (page: Page) => region(page, 'Scénarios non proposés');
const raison = (page: Page, texte: string) => nonProposes(page).getByRole('button', { name: `Modifier la saisie\u202f: ${texte}`, exact: true });
const titres = (l: Page | Locator) => l.getByRole('heading').evaluateAll((els) => els.map((e) => [Number(e.tagName.slice(1)), e.textContent]));
const survolerLeGraphique = async (page: Page, figure: Locator) => {
  await figure.scrollIntoViewIfNeeded();
  const boite = (await figure.boundingBox())!;
  await page.mouse.move(boite.x + boite.width / 2, boite.y + boite.height / 2);
};

test('titre chaque section de la Synthèse et de la Retraite', async ({ page }) => {
  await remplirParcours(page);
  await expect(nonProposes(page)).toBeVisible();
  expect(await titres(page)).toEqual([
    [1, 'Synthèse'],
    [2, 'Meilleur scénario en 2059'],
    [2, 'Classement en 2059'],
    [2, 'Scénarios non proposés'],
    [2, 'Patrimoine net liquidable en 2059'],
  ]);
  await onglet(page, 'Retraite').click();
  expect(await titres(page)).toEqual([
    [1, 'Retraite'],
    [2, 'Meilleur reste à vivre à la retraite'],
    [2, 'Reste à vivre à la retraite'],
    [2, 'Scénarios non proposés'],
    [2, 'Capital restant en 2059'],
  ]);
  await expect(page.locator('main section:not([aria-labelledby])')).toHaveCount(0);
});

test('titre chaque section de la feuille de détail', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await page.getByRole('button', { name: 'Détail\u202f: Acheter la résidence principale' }).click();
  const feuille = page.getByRole('dialog', { name: 'Acheter la résidence principale' });
  expect(await titres(feuille)).toEqual([
    [2, 'Acheter la résidence principale'],
    [3, 'Patrimoine net liquidable en 2059'],
    [3, 'Résultats en 2059'],
    [3, 'Chronologie'],
    [3, 'Achat en 2027\u202f: Résidence principale'],
    [3, 'Achat en 2035\u202f: Résidence suivante'],
    [3, 'Placements'],
  ]);
});

test('distingue titre, texte courant et texte secondaire', async ({ page }) => {
  await remplirParcours(page);
  const style = (l: Locator) => l.evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e).color]);
  const titre = await style(page.getByRole('heading', { level: 2, name: 'Classement en 2059' }));
  for (const autre of await page.locator('main section h2').all()) expect(await style(autre)).toEqual(titre);
  const courant = await style(page.getByRole('list', { name: 'Scénarios', exact: true }).locator('[data-nom]').first());
  const secondaire = await style(nonProposes(page).getByText(/^Locataire \+ bien locatif/));
  expect(parseFloat(titre[0]!)).toBeGreaterThan(parseFloat(courant[0]!));
  expect(courant[1]).not.toBe(secondaire[1]);
});

test('écrit tous les textes avec un contraste d’au moins 4,5:1', async ({ page }) => {
  await remplirParcours(page);
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
    expect(await contrastesInsuffisants(page, '#root')).toEqual([]);
    const premier = page.getByRole('list', { name: 'Scénarios', exact: true }).getByRole('listitem').first();
    await premier.getByRole('button').first().hover();
    await expect.poll(() => premier.evaluate((e) => getComputedStyle(e.nextElementSibling!).opacity)).toBe('0.5');
    expect(await contrastesInsuffisants(page, 'main ol')).toEqual([]);
    await page.getByRole('button', { name: 'Détail\u202f: Rester locataire' }).click();
    if (nom === 'Synthèse') await expect(page.getByRole('dialog').locator('svg.recharts-surface')).toBeVisible();
    await page.waitForFunction(() => document.getAnimations().length === 0);
    expect(await contrastesInsuffisants(page, 'dialog[open]')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  }
});

test('regroupe par raison les scénarios non proposés', async ({ page }) => {
  await remplirParcours(page);
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(nonProposes(page).getByRole('listitem')).toHaveText([
      'Aucun déménagement saisiAcheter puis louer la résidence principale',
      'Aucun bien locatif saisiLocataire + bien locatif, Investir avant d’habiter, Résidence principale puis locatif',
    ]);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
    expect(await textesSous12px(page)).toBe(0);
  }
});

test('mène de la raison au champ à remplir, à la souris comme au clavier', async ({ page }) => {
  await remplirParcours(page);
  await raison(page, 'Aucun bien locatif saisi').click();
  await expect(section(page, 'Locatifs')).toBeChecked();
  const ajouter = page.getByRole('button', { name: 'Ajouter un bien locatif' });
  await expect(ajouter).toBeFocused();
  await expect(ajouter).toHaveCSS('outline-style', 'solid');

  await onglet(page, 'Retraite').click();
  await raison(page, 'Aucun déménagement saisi').focus();
  await page.keyboard.press('Enter');
  await expect(section(page, 'Résidence')).toBeChecked();
  const ville = region(page, 'Logement à la retraite').getByRole('combobox', { name: 'Ville' });
  await expect(ville).toBeFocused();
  await expect(ville).toBeInViewport();
  const sousLaBarre = await ville.evaluate((e) => e.getBoundingClientRect().bottom > document.querySelector('nav')!.getBoundingClientRect().top);
  expect(sousLaBarre).toBe(false);
});

test('ouvre les paramètres avancés qui cachent le champ à remplir, une seule fois', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await region(page, 'Ménage').getByRole('textbox', { name: 'Âge moyen' }).fill('58');
  await onglet(page, 'Synthèse').click();
  await raison(page, 'Retraite trop proche pour un achat différé').click();
  await expect(section(page, 'Ménage')).toBeChecked();
  const depart = page.getByRole('textbox', { name: 'Départ à la retraite' });
  await expect(depart).toBeFocused();
  await section(page, 'Résidence').check();
  await section(page, 'Ménage').check();
  await expect(depart).toBeHidden();
  await onglet(page, 'Synthèse').click();
  await onglet(page, 'Saisie').click();
  await expect(depart).toBeHidden();
});

test('explique les scénarios impossibles, regroupés par raison', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await region(page, 'Ménage').getByRole('textbox', { name: 'Budget logement et épargne' }).fill('300');
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    const impossibles = region(page, 'Scénarios impossibles').getByRole('listitem');
    await expect(impossibles.first()).toHaveText(/^Coût du logement supérieur au budget mensuel en 2027.*Rester locataire/);
    const raisons = await impossibles.evaluateAll((els) => els.map((e) => e.firstElementChild?.textContent));
    expect(new Set(raisons).size).toBe(raisons.length);
  }
});

test('annonce l’année et les valeurs lues au survol des graphiques', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  const annonce = (l: Locator) => l.evaluate((e) => e.closest('[aria-live="polite"]') !== null);
  await survolerLeGraphique(page, page.locator('main figure'));
  const titre = page.getByRole('heading', { name: /^Patrimoine net liquidable en/ });
  await expect(titre).not.toHaveText('Patrimoine net liquidable en 2059');
  expect(await annonce(titre)).toBe(true);
  expect(await annonce(page.getByRole('list', { name: 'Courbes affichées' }).locator('[data-valeur]').first())).toBe(true);
  await page.mouse.move(0, 0);
  await page.getByRole('button', { name: 'Détail\u202f: Acheter la résidence principale' }).click();
  const feuille = page.getByRole('dialog');
  await page.waitForFunction(() => document.getAnimations().length === 0);
  await survolerLeGraphique(page, feuille.locator('figure'));
  const titreDetail = feuille.getByRole('heading', { name: /^Patrimoine net liquidable en/ });
  await expect(titreDetail).not.toHaveText('Patrimoine net liquidable en 2059');
  expect(await annonce(titreDetail)).toBe(true);
  expect(await annonce(feuille.locator('[data-total]'))).toBe(true);
});
