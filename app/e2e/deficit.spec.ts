import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { bords, debordement } from './outils';
import { onglet, remplirParcours, section } from './remplir';

const PRELEVEMENT = 'Pris sur l’épargne';
const ACHAT = 'Acheter et y vivre';

const remplir = (page: Page, age: string, pension: string) =>
  remplirParcours(page, [['Deux personnes', age], ['3000', '2800'], ['30%'], ['60000', '15000'], ['1800'], ['Moyenne nationale', '60'], ['Non'], ['Non'], [pension]]);

const parts = (page: Page) => page.locator('[data-parts]');
const classement = (page: Page) => page.getByRole('list', { name: 'Scénarios' });

const detailler = async (page: Page, nom: string) => {
  await page.getByRole('button', { name: `Détail\u202f: ${nom}` }).click();
  return page.getByRole('dialog', { name: nom });
};

const montant = (t: string) => Number(t.replace('−', '-').replace(/[^\d-]/g, ''));

test('écarte un scénario dont le déficit n’est pas financé, avec l’année et le montant mensuel, et mène à la pension', async ({ page }) => {
  await remplir(page, '54', '300');
  const raison = /En 2047, votre pension et votre épargne ne couvriront plus vos dépenses de logement\s: il manquera \d+€ par mois/;
  for (const ecran of ['Synthèse', 'Retraite']) {
    await onglet(page, ecran).click();
    await expect(page.getByRole('region', { name: 'Hypothèses non valides', exact: true }).getByRole('button')).toHaveText([raison]);
    await expect(classement(page).locator('[data-nom]')).toHaveText(['Rester locataire']);
  }
  await page.getByRole('button', { name: raison }).click();
  const pension = page.getByRole('textbox', { name: 'Pension de retraite' });
  await expect(pension).toBeFocused();
  await expect(pension).toHaveAccessibleDescription(raison);
  await pension.fill('1200');
  await onglet(page, 'Synthèse').click();
  await expect(page.getByRole('region', { name: 'Hypothèses non valides', exact: true })).toHaveCount(0);
});

test('montre dans la Retraite et dans les détails ce qui est pris sur l’épargne @largeurs', async ({ page }) => {
  await remplir(page, '50', '300');
  await onglet(page, 'Retraite').click();
  await page.evaluate(() => document.fonts.ready);
  await expect(parts(page)).toHaveText(`PensionRevenu du patrimoineLoyers nets${PRELEVEMENT}Coût du logement`);
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  const auRepos = await bords(parts(page));
  await classement(page).getByRole('button', { name: new RegExp(`^\\d\\s*${ACHAT}`) }).hover();
  const montants = parts(page).locator('[data-montant]');
  await expect(montants).toHaveCount(5);
  expect(await bords(parts(page))).toEqual(auRepos);
  const legende = await montants.allInnerTexts();
  expect(montant(legende[3]!)).toBeGreaterThan(0);

  const feuille = await detailler(page, ACHAT);
  const lignes = await feuille.getByRole('region', { name: 'Moyenne mensuelle en euros constants' }).getByRole('definition').allInnerTexts();
  expect(lignes.slice(0, 5)).toEqual(legende);
  expect(Math.abs(legende.reduce((s, t) => s + montant(t), 0) - montant(lignes[5]!))).toBeLessThanOrEqual(3);
  await page.keyboard.press('Escape');
  await expect(feuille).toBeHidden();
  const sansDeficit = await detailler(page, 'Rester locataire');
  await expect(sansDeficit.getByText('Pension', { exact: true })).toBeVisible();
  await expect(sansDeficit.getByText(PRELEVEMENT)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sansDeficit).toBeHidden();

  await onglet(page, 'Synthèse').click();
  const synthese = await detailler(page, ACHAT);
  await expect(synthese.locator('dt', { hasText: PRELEVEMENT }).locator('+ dd')).toHaveText(legende[3]!);
  expect(await synthese.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
});

test('dit que les frais de garantie ne valent que pour l’achat immédiat, seulement si un second achat est prévu', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await section(page, 'Logement').check();
  const acquisition = page.getByRole('region', { name: 'Logement à acquérir' });
  await acquisition.getByRole('button', { name: 'Paramètres avancés' }).click();
  const garantie = acquisition.getByRole('textbox', { name: 'Frais de garantie' });
  const aide = /Pour un achat dès maintenant, recalculés pour le suivant/;
  await expect(garantie).not.toHaveAccessibleDescription(aide);
  await page.getByRole('region', { name: 'Logement plus grand' }).getByRole('combobox', { name: 'Logement plus grand prévu' }).selectOption('Oui');
  await expect(garantie).toHaveAccessibleDescription(aide);
});
