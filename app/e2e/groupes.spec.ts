import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies, contrastesInsuffisants, debordement, nombreDeLignes } from './outils';
import { choixDuGroupe, DEFINITIF, onglet, ouvrirOnglet, permettreDeuxPrets, PLUS_VALUE, prevoirPlusGrand, remplirParcours, remplirSaisie, RETOUR, section } from './remplir';

const RESTE = 'Je reste';
const NOMS_DU_RETOUR = ['Acheter, louer mon logement, puis y revenir', 'Locataire + bien locatif', 'Rester locataire'];

const classement = (page: Page) => page.getByRole('list', { name: 'Scénarios' });
const noms = async (page: Page) => (await classement(page).locator('[data-nom]').allInnerTexts()).sort();
const ligneDuGroupe = (page: Page) => page.locator('[data-groupe]');

test('affiche « Je reste » sans choix à faire quand aucun projet n’est prévu', async ({ page }) => {
  await remplirParcours(page);
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(ligneDuGroupe(page)).toHaveText(`Grouper par${RESTE}`);
    await expect(choixDuGroupe(page)).toHaveCount(0);
  }
});

test('ne montre que les scénarios du groupe choisi, dans la Synthèse et la Retraite', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await expect(choixDuGroupe(page)).toHaveValue(RESTE);
  await expect(choixDuGroupe(page).getByRole('option')).toHaveText([RESTE, RETOUR, DEFINITIF]);
  await page.getByLabel('Horizon').fill('2070');
  const courbesAvant = await page.getByRole('list', { name: 'Courbes affichées' }).locator('[data-nom]').allInnerTexts();
  await choixDuGroupe(page).selectOption(RETOUR);
  expect(await noms(page)).toEqual(NOMS_DU_RETOUR);
  await expect(page.getByLabel('Horizon')).toHaveValue('2070');
  const premier = await classement(page).locator('[data-nom]').first().innerText();
  await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ }).locator('[data-nom]')).toHaveText(premier);
  expect((await page.getByRole('list', { name: 'Courbes affichées' }).locator('[data-nom]').allInnerTexts()).sort()).toEqual(NOMS_DU_RETOUR);
  await onglet(page, 'Retraite').click();
  await expect(choixDuGroupe(page)).toHaveValue(RETOUR);
  expect(await noms(page)).toEqual(NOMS_DU_RETOUR);
  await choixDuGroupe(page).selectOption(RESTE);
  await onglet(page, 'Synthèse').click();
  await expect(choixDuGroupe(page)).toHaveValue(RESTE);
  await page.getByLabel('Horizon').fill('2070');
  expect(await page.getByRole('list', { name: 'Courbes affichées' }).locator('[data-nom]').allInnerTexts()).toHaveLength(courbesAvant.length);
});

test('revient à « Je reste » quand le départ n’est plus prévu', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await choixDuGroupe(page).selectOption(RETOUR);
  await onglet(page, 'Saisie').click();
  await section(page, 'Logement').check();
  await page.getByRole('combobox', { name: 'Départ prévu' }).selectOption('Non');
  await onglet(page, 'Synthèse').click();
  await expect(ligneDuGroupe(page)).toContainText(RESTE);
  await expect(choixDuGroupe(page)).toHaveCount(0);
  await expect(classement(page).getByRole('listitem')).toHaveCount(6);
});

test('n’écarte que les scénarios du groupe choisi', async ({ page }) => {
  await ouvrirOnglet(page, 'Saisie');
  await section(page, 'Ménage').check();
  await page.getByRole('region', { name: 'Ménage' }).getByRole('textbox', { name: 'Budget logement et épargne' }).fill('1900');
  await onglet(page, 'Synthèse').click();
  const mise = page.getByText(/votre résidence principale mise en location vous fait dépasser/);
  await expect(classement(page)).toBeVisible();
  await expect(mise).toHaveCount(0);
  await choixDuGroupe(page).selectOption(RETOUR);
  await expect(mise).toBeVisible();
});

const REVENDRE_LA_BAS = 'Acheter, revendre, racheter là-bas';
const GARDER_LA_BAS = 'Acheter, garder et louer mon logement, acheter là-bas';

test('reste lisible quand garder le logement dépasse le taux d’endettement', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await choixDuGroupe(page).selectOption(DEFINITIF);
  expect(await noms(page)).toEqual([REVENDRE_LA_BAS, 'Rester locataire']);
  await page.getByRole('button', { name: /^Modifier la saisie.*En \d{4}, taux d’endettement trop élevé si vous gardez votre logement/ }).click();
  await expect(page.getByRole('region', { name: 'Départ' }).getByRole('textbox', { name: 'Prix d’achat' })).toBeFocused();
});

test('décrit les deux logements et leurs prêts dans le détail', async ({ page }) => {
  await remplirSaisie(page);
  await permettreDeuxPrets(page);
  await onglet(page, 'Synthèse').click();
  await choixDuGroupe(page).selectOption(DEFINITIF);
  await page.getByRole('button', { name: `Détail\u202f: ${GARDER_LA_BAS}` }).click();
  const feuille = page.getByRole('dialog');
  await expect(feuille.getByRole('region', { name: 'Chronologie' }).locator('dt')).toHaveText(['Achat\u202f: Résidence principale', 'Mise en location\u202f: Résidence principale', 'Achat\u202f: Logement après le départ', 'Plafond du PEA atteint', 'Retraite']);
  for (const titre of ['Achat en 2027\u202f: Résidence principale', 'Achat en 2035\u202f: Logement après le départ']) {
    for (const fait of ['Emprunt', 'Mensualité avec assurance']) await expect(feuille.getByRole('region', { name: titre }).getByText(fait, { exact: true })).toBeVisible();
  }
});

const REVENDRE_PLUS_GRAND = 'Acheter, revendre, racheter plus grand';
const GARDER_PLUS_GRAND = 'Acheter, garder et louer mon logement, acheter plus grand';

test('propose « Plus-value » dès qu’un logement plus grand est prévu, sans la comparer aux autres groupes', async ({ page }) => {
  await remplirSaisie(page);
  await permettreDeuxPrets(page);
  await prevoirPlusGrand(page);
  await onglet(page, 'Synthèse').click();
  await expect(choixDuGroupe(page).getByRole('option')).toHaveText([RESTE, RETOUR, DEFINITIF, PLUS_VALUE]);
  await choixDuGroupe(page).selectOption(PLUS_VALUE);
  expect(await noms(page)).toEqual([GARDER_PLUS_GRAND, REVENDRE_PLUS_GRAND, 'Rester locataire']);
  await onglet(page, 'Saisie').click();
  await section(page, 'Logement').check();
  await page.getByRole('combobox', { name: 'Départ prévu' }).selectOption('Non');
  await onglet(page, 'Synthèse').click();
  await expect(choixDuGroupe(page).getByRole('option')).toHaveText([RESTE, PLUS_VALUE]);
  await expect(choixDuGroupe(page)).toHaveValue(PLUS_VALUE);
});

test('montre dans le détail ce que rapporte la revente et ce qui sert d’apport au logement suivant', async ({ page }) => {
  await remplirSaisie(page);
  await prevoirPlusGrand(page);
  await onglet(page, 'Synthèse').click();
  await choixDuGroupe(page).selectOption(PLUS_VALUE);
  await page.getByRole('button', { name: `Détail\u202f: ${REVENDRE_PLUS_GRAND}` }).click();
  const feuille = page.getByRole('dialog');
  await expect(feuille.getByRole('heading', { name: /^(Achat|Revente) en/ })).toHaveText(['Achat en 2027\u202f: Résidence principale', 'Revente en 2040\u202f: Résidence principale', 'Achat en 2040\u202f: Logement plus grand']);
  const lire = async (titre: string) => {
    const faits = feuille.getByRole('region', { name: titre });
    const [libelles, valeurs] = await Promise.all([faits.locator('dt').allInnerTexts(), faits.locator('dd').allInnerTexts()]);
    return new Map(libelles.map((l, i) => [l, Number(valeurs[i]!.replace('\u2212', '-').replace(/[^\d-]/g, ''))]));
  };
  const revente = await lire('Revente en 2040\u202f: Résidence principale');
  expect([...revente.keys()]).toEqual(['Prix de revente', 'Frais de revente', 'Prêt remboursé', 'Indemnités de remboursement anticipé', 'Produit net de la revente']);
  const [prix, frais, pret, indemnites, produit] = [...revente.values()] as [number, number, number, number, number];
  expect(Math.abs(prix - frais - pret - indemnites - produit)).toBeLessThanOrEqual(2);
  const achat = await lire('Achat en 2040\u202f: Logement plus grand');
  expect(achat.get('Produit net de la revente')).toBe(produit);
  expect(Math.abs(achat.get('Placements vendus après impôt')! + produit - achat.get('Apport')! - (achat.get('Épargne replacée') ?? 0))).toBeLessThanOrEqual(2);
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
});

test('se choisit au clavier, avec un focus visible', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  const choix = choixDuGroupe(page);
  await page.getByLabel('Horizon').focus();
  await page.keyboard.press('Tab');
  await expect(choix).toBeFocused();
  await expect(ligneDuGroupe(page)).toHaveCSS('outline-style', 'solid');
  await page.keyboard.type('Je pars');
  await expect(choix).toHaveValue(RETOUR);
  await expect(choix).toBeFocused();
  expect(await noms(page)).toEqual(NOMS_DU_RETOUR);
});

for (const tab of ['Synthèse', 'Retraite']) {
  test(`place le choix du groupe entre le titre du classement et sa légende dans l’onglet ${tab} @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    const region = page.getByRole('region', { name: tab === 'Synthèse' ? /^Classement en/ : 'Reste à vivre à la retraite', exact: true });
    const cadres = await Promise.all([region.getByRole('heading'), region.locator('[data-groupe]'), region.locator('[data-parts]'), region.getByRole('list', { name: 'Scénarios' })].map((l) => l.boundingBox()));
    for (const [i, cadre] of cadres.slice(1).entries()) expect(cadre!.y).toBeGreaterThanOrEqual(cadres[i]!.y + cadres[i]!.height);
  });

  test(`tient dès 320px dans l’onglet ${tab} @largeurs`, async ({ page }) => {
    await remplirSaisie(page);
    await prevoirPlusGrand(page);
    await onglet(page, tab).click();
    for (const largeur of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width: largeur, height: 844 });
      for (const groupe of [RETOUR, DEFINITIF, PLUS_VALUE, RESTE]) {
        await choixDuGroupe(page).selectOption(groupe);
        await animationsFinies(page);
        expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
        const coupes = await page.locator('[data-groupe] > span, [data-nom]').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent));
        expect(coupes).toEqual([]);
        expect(await nombreDeLignes(ligneDuGroupe(page).locator('[data-valeur-liste]'))).toBeLessThanOrEqual(2);
        const cadre = await choixDuGroupe(page).boundingBox();
        expect(cadre!.height).toBeGreaterThanOrEqual(44);
      }
    }
    expect(await contrastesInsuffisants(page, '[data-groupe]')).toEqual([]);
  });
}

test('affiche les autres groupes en suivant les indications de l’onglet Scénarios', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Scénarios').click();
  for (const [groupe, champ] of [['Je pars de ma ville, je reviens à la retraite', 'Départ prévu'], [DEFINITIF, 'Départ prévu'], [PLUS_VALUE, 'Logement plus grand prévu']] as const) {
    const explication = page.locator('details', { has: page.getByRole('heading', { name: groupe, exact: true }) });
    await explication.locator('summary').click();
    await expect(explication.getByText(/^Pour l’afficher/)).toBeVisible();
    await expect(explication).toContainText(`dans l’onglet Saisie, section Logement, répondez «\u202fOui\u202f» à «\u202f${champ}\u202f»`);
  }
  await onglet(page, 'Saisie').click();
  await section(page, 'Logement').check();
  const depart = page.getByRole('region', { name: 'Départ' });
  await depart.getByRole('combobox', { name: 'Départ prévu' }).selectOption('Oui');
  await depart.getByRole('textbox', { name: 'Âge au départ' }).fill('40');
  await depart.getByRole('combobox', { name: 'Ville' }).selectOption('Rennes');
  await depart.getByRole('textbox', { name: 'Surface' }).fill('75');
  const plusGrand = page.getByRole('region', { name: 'Logement plus grand' });
  await plusGrand.getByRole('combobox', { name: 'Logement plus grand prévu' }).selectOption('Oui');
  await plusGrand.getByRole('textbox', { name: 'Âge au déménagement' }).fill('45');
  await plusGrand.getByRole('textbox', { name: 'Surface' }).fill('90');
  await onglet(page, 'Synthèse').click();
  await expect(choixDuGroupe(page).getByRole('option')).toHaveText([RESTE, RETOUR, DEFINITIF, PLUS_VALUE]);
});
