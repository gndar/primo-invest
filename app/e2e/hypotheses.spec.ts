import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { onglet, ouvrirOnglet, section } from './remplir';

const ouvrir = async (page: Page) => {
  await ouvrirOnglet(page, 'Synthèse');
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  return page.getByRole('dialog', { name: 'Hypothèses de marché' });
};

const ligne = (page: Page) => page.getByRole('button', { name: /^Hypothèses de marché/ });
const valeurCarte = (page: Page) => page.getByRole('region', { name: /^Meilleur scénario en/ }).locator('[data-valeur]');
const classement = (page: Page) => page.getByRole('list', { name: 'Scénarios' }).locator('[data-valeur]');

test('passe en Personnalisé et recalcule dès qu’une hypothèse change, sans quitter la feuille', async ({ page }) => {
  const feuille = await ouvrir(page);
  const avant = await classement(page).allInnerTexts();
  const rendement = feuille.getByRole('textbox', { name: 'Rendement de la bourse' });
  await expect(rendement).toHaveValue('6');
  await rendement.fill('3,5');
  await expect(feuille).toBeVisible();
  await expect(ligne(page)).toContainText('Personnalisé');
  await expect(feuille.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(feuille.getByRole('radio', { name: 'Central' })).not.toBeChecked();
  await expect.poll(() => classement(page).allInnerTexts()).not.toEqual(avant);
  await feuille.getByRole('radio', { name: 'Central' }).check();
  await expect(rendement).toHaveValue('6');
  await expect(ligne(page)).toContainText('Central');
  await expect.poll(() => classement(page).allInnerTexts()).toEqual(avant);
});

for (const [cas, texte, message] of [
  ['hors bornes', '40', 'Entre −5% et 15%'],
  ['vidée', '', 'À renseigner'],
  ['illisible', '2x', 'Nombre attendu'],
] as const) {
  test(`garde une hypothèse ${cas}, sans résultat ni fermeture de la feuille`, async ({ page }) => {
    const feuille = await ouvrir(page);
    const inflation = feuille.getByRole('textbox', { name: 'Inflation' });
    await inflation.fill(texte);
    await expect(inflation).toBeFocused();
    await expect(inflation).toHaveAttribute('aria-invalid', 'true');
    await expect(feuille.getByText(message)).toBeVisible();
    await expect(page.locator('[data-valeur]')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Compléter ma saisie' })).toBeVisible();
    await page.reload();
    await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
    await expect(page.getByRole('main').getByRole('radio', { name: 'Marché' })).toBeChecked();
    await expect(page.getByRole('main').getByText(message)).toBeVisible();
    await page.getByRole('main').getByRole('textbox', { name: 'Inflation' }).fill('2');
    await page.getByRole('button', { name: 'Synthèse' }).click();
    await expect(valeurCarte(page)).toBeVisible();
    await expect(ligne(page)).toContainText('Central');
  });
}

test('garde l’horizon et les courbes choisis pendant qu’une hypothèse est corrigée', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await page.getByLabel('Horizon').fill('2040');
  const premiere = page.getByRole('list', { name: 'Scénarios' }).locator('[aria-pressed="true"]').first();
  await premiere.click();
  await expect(page.locator('main figure .recharts-line')).toHaveCount(2);
  await ligne(page).click();
  const inflation = page.getByRole('dialog').getByRole('textbox', { name: 'Inflation' });
  await inflation.fill('');
  await inflation.fill('3');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Horizon')).toHaveValue('2040');
  await expect(page.locator('main figure .recharts-line')).toHaveCount(2);
});

test('applique un krach, une stagnation puis une crise à la japonaise', async ({ page }) => {
  const feuille = await ouvrir(page);
  const avant = await valeurCarte(page).innerText();
  const evenementMarche = feuille.getByRole('combobox', { name: 'Événement de marché' });
  await expect(evenementMarche).toHaveValue('aucun');
  await evenementMarche.selectOption('Krach comme en 2008');
  await expect(feuille.getByRole('combobox', { name: 'Année du krach' })).toHaveValue('2027');
  await expect(valeurCarte(page)).not.toHaveText(avant);
  await expect(ligne(page)).toContainText('Central, krach en 2027 comme en 2008');
  const anneesKrach = await feuille.getByRole('combobox', { name: 'Année du krach' }).locator('option').allInnerTexts();
  expect(anneesKrach.at(-1)).toBe('2083');
  const krachDebut = await valeurCarte(page).innerText();
  await feuille.getByRole('combobox', { name: 'Année du krach' }).selectOption('2059');
  await expect(valeurCarte(page)).not.toHaveText(krachDebut);
  await evenementMarche.selectOption('Stagnation');
  await expect(feuille.getByRole('combobox', { name: 'Année du krach' })).toHaveCount(0);
  await expect(feuille.getByRole('combobox', { name: 'Durée de la stagnation' })).toHaveValue('10');
  await feuille.getByRole('combobox', { name: 'Durée de la stagnation' }).selectOption('30');
  await expect(ligne(page)).toContainText(/Central, stagnation de \d{4} à \d{4}/);
  const debuts = await feuille.getByRole('combobox', { name: 'Début de la stagnation' }).locator('option').allInnerTexts();
  expect(debuts.at(-1)).toBe('2054');
  await evenementMarche.selectOption('Crise à la japonaise');
  await expect(feuille.getByRole('combobox', { name: 'Durée de la stagnation' })).toHaveCount(0);
  const debutCrise = feuille.getByRole('combobox', { name: 'Début de la crise' });
  await expect(debutCrise).toHaveValue('2027');
  expect((await debutCrise.locator('option').allInnerTexts()).at(-1)).toBe('2074');
  await expect(valeurCarte(page)).not.toHaveText(avant);
  const criseDebut = await classement(page).allInnerTexts();
  await debutCrise.selectOption('2050');
  await expect(ligne(page)).toContainText('Central, crise à la japonaise de 2050 à 2059');
  expect(await ligne(page).getByText('Hypothèses de marché', { exact: true }).evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))).toBe(1);
  await expect.poll(() => classement(page).allInnerTexts()).not.toEqual(criseDebut);
  await evenementMarche.selectOption('Aucun');
  await expect(valeurCarte(page)).toHaveText(avant);
  await expect(ligne(page)).not.toContainText(',');
});

test('replie les paramètres avancés avec des valeurs prudentes', async ({ page }) => {
  const feuille = await ouvrir(page);
  const section = feuille.getByRole('button', { name: 'Paramètres avancés' });
  await expect(section).toHaveAttribute('aria-expanded', 'false');
  await expect(feuille.getByRole('textbox', { name: 'Frais de revente' })).toBeHidden();
  await section.click();
  await expect(section).toHaveAttribute('aria-expanded', 'true');
  await expect(feuille.getByRole('textbox', { name: 'Frais de revente' })).toHaveValue('6');
  await expect(feuille.getByRole('textbox', { name: 'Taux du Livret A' })).toHaveValue('1,7');
  for (const [nom, valeur] of [['Vacance locative', '5'], ['Gestion locative', '10'], ['Gros travaux', '25'], ['Mobilier d’un meublé', '5\u202f000']] as const) {
    await expect(feuille.getByRole('textbox', { name: nom })).toHaveValue(valeur);
  }
  const locatif = page.locator('li[data-id="Locataire + bien locatif"] [data-valeur]');
  const avant = await locatif.getAttribute('data-valeur');
  await feuille.getByRole('textbox', { name: 'Gros travaux' }).fill('60');
  await expect(locatif).not.toHaveAttribute('data-valeur', avant!);
  await feuille.getByRole('textbox', { name: 'Gros travaux' }).fill('25');
  await feuille.getByRole('textbox', { name: 'Frais de revente' }).fill('8');
  await expect(ligne(page)).toContainText('Personnalisé');
  const debord = await feuille.evaluate((d) => d.scrollWidth - d.clientWidth);
  expect(debord).toBe(0);
});

test('retire le mobilier quand aucun bien ne peut être meublé et le rend avec sa valeur', async ({ page }) => {
  const feuille = await ouvrir(page);
  const mobilier = page.getByRole('textbox', { name: 'Mobilier d’un meublé' });
  await feuille.getByRole('button', { name: 'Paramètres avancés' }).click();
  await mobilier.fill('60000');
  await expect(feuille.getByText('Entre 0€ et 50\u202f000€')).toBeVisible();
  await expect(valeurCarte(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await onglet(page, 'Saisie').click();
  await section(page, 'Locatifs').check();
  await page.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('reel-foncier');
  await section(page, 'Marché').check();
  await page.getByRole('main').getByRole('button', { name: 'Paramètres avancés' }).click();
  await expect(page.getByRole('main').getByRole('textbox', { name: 'Vacance locative' })).toBeVisible();
  await expect(mobilier).toHaveCount(0);
  await onglet(page, 'Synthèse').click();
  await expect(valeurCarte(page)).toBeVisible();
  await expect(ligne(page)).toContainText('Central');
  await ligne(page).click();
  await feuille.getByRole('button', { name: 'Paramètres avancés' }).click();
  await expect(feuille.getByRole('textbox', { name: 'Vacance locative' })).toBeVisible();
  await expect(mobilier).toHaveCount(0);
  await page.keyboard.press('Escape');
  await onglet(page, 'Saisie').click();
  await section(page, 'Locatifs').check();
  await page.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('lmnp-reel');
  await section(page, 'Marché').check();
  await expect(mobilier).toHaveValue('60\u202f000');
});
