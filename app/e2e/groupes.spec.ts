import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies, contrastesInsuffisants, debordement, nombreDeLignes } from './outils';
import { choixDuGroupe, onglet, ouvrirOnglet, remplirParcours, RETOUR, section } from './remplir';

const RESTE = 'Je reste';
const NOMS_DU_RETOUR = ['Acheter, louer mon logement, puis y revenir', 'Locataire + bien locatif', 'Rester locataire'];

const classement = (page: Page) => page.getByRole('list', { name: 'Scénarios' });
const noms = async (page: Page) => (await classement(page).locator('[data-nom]').allInnerTexts()).sort();
const ligneDuGroupe = (page: Page) => page.locator('[data-groupe]');

test('affiche « Je reste » sans choix à faire quand aucun projet n’est prévu', async ({ page }) => {
  await remplirParcours(page);
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(ligneDuGroupe(page)).toHaveText(`Groupe${RESTE}`);
    await expect(choixDuGroupe(page)).toHaveCount(0);
  }
});

test('ne montre que les scénarios du groupe choisi, dans la Synthèse et la Retraite', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await expect(choixDuGroupe(page)).toHaveValue(RESTE);
  await expect(choixDuGroupe(page).getByRole('option')).toHaveText([RESTE, RETOUR]);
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

test('se choisit au clavier, avec un focus visible', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  const choix = choixDuGroupe(page);
  await page.getByRole('radio', { name: '€ constants' }).focus();
  await page.keyboard.press('Tab');
  await expect(choix).toBeFocused();
  await expect(ligneDuGroupe(page)).toHaveCSS('outline-style', 'solid');
  await page.keyboard.type('Je pars');
  await expect(choix).toHaveValue(RETOUR);
  await expect(choix).toBeFocused();
  expect(await noms(page)).toEqual(NOMS_DU_RETOUR);
});

for (const tab of ['Synthèse', 'Retraite']) {
  test(`tient dès 320px dans l’onglet ${tab} @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    for (const largeur of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width: largeur, height: 844 });
      for (const groupe of [RETOUR, RESTE]) {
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
