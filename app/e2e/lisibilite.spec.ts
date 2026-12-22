import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies, contrastesInsuffisants, debordement, survolerLeGraphique, textesHorsColonne, textesSous12px } from './outils';
import { onglet, ouvrirOnglet, remplirParcours, remplirSaisie, section } from './remplir';

const region = (page: Page, nom: string) => page.getByRole('region', { name: nom, exact: true });
const nonProposes = (page: Page) => region(page, 'Scénarios non proposés');
const raison = (page: Page, texte: string) => nonProposes(page).getByRole('button', { name: `Modifier la saisie\u202f: ${texte}`, exact: true });
const pastilles = (page: Page) => page.getByRole('button', { name: /^Hypothèse non valide/ });
const sansTitre = (l: Locator) => l.locator('section:not([aria-labelledby])');
const hauteurTouchable = (l: Locator) => l.evaluate((e) => parseFloat(getComputedStyle(e, '::after').height));
const titres = (l: Page | Locator) => l.getByRole('heading').evaluateAll((els) => els.map((e) => [Number(e.tagName.slice(1)), e.textContent]));

test('titre chaque section de la Synthèse et de la Retraite', async ({ page }) => {
  await remplirParcours(page);
  await expect(nonProposes(page)).toBeVisible();
  expect(await titres(page)).toEqual([
    [1, 'Synthèse'],
    [2, 'Meilleur scénario pour 2059'],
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
  await expect(sansTitre(page.getByRole('main'))).toHaveCount(0);
});

const MARCHE = [
  [3, 'Taux saisis'],
  [3, 'Événement de marché'],
];

const deplier = async (l: Locator) => {
  for (const repli of await l.getByRole('button', { name: /^Paramètres avancés/ }).all()) if ((await repli.getAttribute('aria-expanded')) === 'false') await repli.click();
};

test('titre chaque section de la Saisie et de la feuille Hypothèses, avec un contraste d’au moins 4,5:1', async ({ page }) => {
  await ouvrirOnglet(page, 'Saisie');
  const main = page.getByRole('main');
  for (const [nom, attendus] of [
    ['Ménage', [[2, 'Ménage']]],
    ['Logement', [[2, 'Logement à acquérir'], [2, 'Logement à la retraite']]],
    ['Locatifs', [[2, 'Studio']]],
    ['Marché', [[2, 'Hypothèses de marché'], ...MARCHE]],
  ] as const) {
    await section(page, nom).check();
    if (nom === 'Marché') await main.getByRole('combobox', { name: 'Type' }).selectOption('Krach');
    await deplier(main);
    await animationsFinies(page);
    expect(await titres(main)).toEqual([[1, 'Saisie'], ...attendus]);
    await expect(sansTitre(main)).toHaveCount(0);
    expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  }
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  const feuille = page.getByRole('dialog');
  await deplier(feuille);
  expect(await titres(feuille)).toEqual([[2, 'Hypothèses de marché'], ...MARCHE]);
  await expect(sansTitre(feuille)).toHaveCount(0);
  await animationsFinies(page);
  expect(await contrastesInsuffisants(page, 'dialog[open]')).toEqual([]);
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
    [3, 'Achat en 2035\u202f: Logement à la retraite'],
    [3, 'Placements'],
  ]);
});

test('distingue titre, texte courant et texte secondaire', async ({ page }) => {
  await remplirParcours(page);
  const style = (l: Locator) => l.evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e).color]);
  const titre = await style(page.getByRole('heading', { level: 2, name: 'Classement en 2059' }));
  for (const autre of await page.locator('main section h2').all()) expect(await style(autre)).toEqual(titre);
  const courant = await style(page.getByRole('list', { name: 'Scénarios', exact: true }).locator('[data-nom]').first());
  const secondaire = await style(page.locator('main label').filter({ hasText: 'Horizon' }).locator('span').last());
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
    await animationsFinies(page);
    expect(await contrastesInsuffisants(page, 'dialog[open]')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  }
});

test('montre une fois chaque raison des scénarios non proposés, sans citer les scénarios @largeurs', async ({ page }) => {
  await remplirParcours(page);
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(nonProposes(page).getByRole('listitem')).toHaveText(['Aucun déménagement saisi', 'Aucun bien locatif saisi']);
    for (const bouton of await nonProposes(page).getByRole('button').all()) {
      await expect(bouton).toHaveAccessibleDescription('');
      expect(await hauteurTouchable(bouton)).toBeGreaterThanOrEqual(44);
    }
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
  await expect(section(page, 'Logement')).toBeChecked();
  const demenagement = region(page, 'Logement à la retraite').getByRole('combobox', { name: 'Déménagement prévu' });
  await expect(demenagement).toBeFocused();
  await expect(demenagement).toBeInViewport();
  const sousLaBarre = await demenagement.evaluate((e) => e.getBoundingClientRect().bottom > document.querySelector('nav')!.getBoundingClientRect().top);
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
  await section(page, 'Logement').check();
  await section(page, 'Ménage').check();
  await expect(depart).toBeHidden();
  await onglet(page, 'Synthèse').click();
  await onglet(page, 'Saisie').click();
  await expect(depart).toBeHidden();
});

test('explique les hypothèses non valides et mène au champ à corriger @largeurs', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  const budget = region(page, 'Ménage').getByRole('textbox', { name: 'Budget logement et épargne' });
  await budget.fill('300');
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    const lignes = region(page, 'Hypothèses non valides').getByRole('listitem');
    await expect(lignes.first()).toHaveText(/^En 2027, votre logement dépasse votre budget de [\d\u202f]+€ par mois$/);
    await expect(lignes.first().getByRole('button')).toHaveAccessibleDescription('');
    const sansMontant = (await lignes.allTextContents()).map((raison) => raison.replace(/[\d\u202f]+€/, ''));
    expect(new Set(sansMontant).size).toBe(sansMontant.length);
    await expect(lignes.getByRole('button')).toHaveCount(await lignes.count());
    await expect(page.getByText(/HCSF|impossible/i)).toHaveCount(0);
    expect(await textesHorsColonne(page)).toEqual([]);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
    await lignes.first().getByRole('button').click();
    await expect(section(page, 'Ménage')).toBeChecked();
    await expect(budget).toBeFocused();
    const depassement = /^En 2027, votre logement dépasse votre budget de [\d\u202f]+€ par mois$/;
    await expect(budget).toHaveAccessibleDescription(depassement);
    await expect(region(page, 'Ménage').getByText(depassement)).toBeVisible();
    await expect(budget).not.toHaveAttribute('aria-invalid', 'true');
    await expect(pastilles(page)).toHaveCount(1);
    await expect(pastilles(page)).toHaveAttribute('aria-expanded', 'true');
    expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  }
});

test('signale le chiffre du bon bien locatif jusqu’à sa correction @largeurs', async ({ page }) => {
  await ouvrirOnglet(page, 'Saisie');
  await section(page, 'Locatifs').check();
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  await page.getByRole('textbox', { name: 'Nom' }).last().fill('Deux-pièces');
  const bien = region(page, 'Deux-pièces');
  await bien.getByRole('combobox', { name: 'Ville type' }).selectOption('Moyenne nationale');
  for (const [nom, valeur] of [['Surface', '40'], ['Prix d’achat', '500000'], ['Loyer perçu', '700'], ['Apport', '45000']] as const) await bien.getByRole('textbox', { name: nom, exact: true }).fill(valeur);
  const prix = bien.getByRole('textbox', { name: 'Prix d’achat' });
  const pastille = bien.getByRole('button', { name: 'Hypothèse non valide\u202f: Prix d’achat' });
  await expect(prix).toHaveAccessibleDescription(/^Taux d’endettement trop élevé/);
  await expect(pastilles(page)).toHaveCount(1);
  await expect(pastille).toHaveAttribute('aria-expanded', 'false');
  const raison = bien.getByText('Taux d’endettement trop élevé');
  await expect(raison).toBeHidden();
  const zone = (await pastille.boundingBox())!;
  expect([zone.width, zone.height]).toEqual([44, 44]);
  const hauteur = (nom: string) => bien.locator('[data-etat]').filter({ has: page.getByRole('textbox', { name: nom, exact: true }) }).evaluate((e) => e.getBoundingClientRect().height);
  expect(await hauteur('Prix d’achat')).toBe(await hauteur('Apport'));
  await prix.focus();
  await page.keyboard.press('Tab');
  await expect(pastille).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(raison).toBeVisible();
  await expect(pastille).toHaveAttribute('aria-expanded', 'true');
  expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
  await pastille.click();
  await expect(raison).toBeHidden();
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });

  await onglet(page, 'Synthèse').click();
  const ligne = region(page, 'Hypothèses non valides').getByRole('listitem');
  await expect(ligne).toHaveText(/^Taux d’endettement trop élevé\u202f: [\d,]+% pour 35% au plus$/);
  await expect(page.getByRole('list', { name: 'Scénarios', exact: true }).getByRole('button', { name: 'Détail\u202f: Locataire + Studio' })).toBeVisible();
  await ligne.getByRole('button').click();
  await expect(prix).toBeFocused();
  await expect(prix).toBeInViewport();

  await prix.fill('150000');
  await expect(pastilles(page)).toHaveCount(0);
  await expect(prix).not.toHaveAccessibleDescription(/endettement/);
  await onglet(page, 'Synthèse').click();
  await expect(region(page, 'Classement en 2059')).toContainText('Locataire + Deux-pièces');
  await expect(region(page, 'Hypothèses non valides')).toHaveCount(0);
});

test('affiche sans débordement le montant de la raison la plus longue @largeurs', async ({ page }) => {
  await remplirSaisie(page);
  await section(page, 'Logement').check();
  const suivant = region(page, 'Logement à la retraite');
  await suivant.getByRole('textbox', { name: 'Prix d’achat', exact: true }).fill('9000000');
  const longue = /^En \d{4}, votre épargne disponible et la revente de votre logement ne couvriront pas les frais d’achat\u202f: il manquera [\d,\u202f]+(k|M)?€$/;
  const pastille = suivant.getByRole('button', { name: 'Hypothèse non valide\u202f: Prix d’achat' });
  await pastille.click();
  await expect(suivant.getByText(longue)).toBeVisible();
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(region(page, 'Hypothèses non valides').getByRole('button', { name: /^Modifier la saisie/ }).filter({ hasText: longue }).first()).toBeVisible();
    expect(await textesHorsColonne(page)).toEqual([]);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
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
  await animationsFinies(page);
  await survolerLeGraphique(page, feuille.locator('figure'));
  const titreDetail = feuille.getByRole('heading', { name: /^Patrimoine net liquidable en/ });
  await expect(titreDetail).not.toHaveText('Patrimoine net liquidable en 2059');
  expect(await annonce(titreDetail)).toBe(true);
  expect(await annonce(feuille.locator('[data-total]'))).toBe(true);
});
