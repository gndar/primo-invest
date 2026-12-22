import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { debordement } from './outils';
import { onglet, remplirParcours, section } from './remplir';

const OPTION = 'Utiliser l’épargne de précaution si l’apport ne suffit pas';

const menage = (page: Page) => page.getByRole('region', { name: 'Ménage' });
const option = (page: Page) => menage(page).getByRole('combobox', { name: OPTION });
const precaution = (page: Page) => menage(page).getByRole('textbox', { name: 'Épargne de précaution', exact: true });
const nonValides = (page: Page) => page.getByRole('region', { name: 'Hypothèses non valides', exact: true });

const saisirApport = async (page: Page, apport: string) => {
  await onglet(page, 'Saisie').click();
  await section(page, 'Logement').check();
  await page.getByRole('region', { name: 'Logement à acquérir' }).getByRole('textbox', { name: 'Apport' }).fill(apport);
};

const choisir = async (page: Page, reponse: 'Oui' | 'Non') => {
  await onglet(page, 'Saisie').click();
  await section(page, 'Ménage').check();
  await option(page).selectOption(reponse);
};

const achatDetaille = async (page: Page) => {
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Détail\u202f: Acheter et y vivre' }).click();
  return page.getByRole('dialog').getByRole('region', { name: 'Achat en 2027\u202f: Résidence principale' });
};

test('utilise l’épargne de précaution seulement si le ménage le choisit, et détaille sa reconstitution @largeurs', async ({ page }) => {
  await remplirParcours(page);
  await saisirApport(page, '55000');
  await onglet(page, 'Synthèse').click();
  await expect(nonValides(page)).toContainText('Votre apport dépasse votre épargne disponible de 10k€');
  await onglet(page, 'Saisie').click();
  await section(page, 'Ménage').check();
  await expect(option(page)).toHaveValue('non');
  await expect(option(page)).toHaveAccessibleDescription(/^Peut avancer un achat, mais réduit souvent le patrimoine final/);
  await expect(precaution(page)).toHaveAccessibleDescription('Jamais utilisée comme apport');
  await choisir(page, 'Oui');
  await expect(precaution(page)).toHaveAccessibleDescription('Complète un apport insuffisant, puis se reconstitue');
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  const achat = await achatDetaille(page);
  await expect(nonValides(page)).toHaveCount(0);
  await expect(achat.locator('dt', { hasText: 'Épargne de précaution prélevée' }).locator('+ dd')).toHaveText('10\u202f000€');
  await expect(achat.locator('dt', { hasText: 'Reconstitution' }).locator('+ dd')).toHaveText('En 9\u00a0mois');
  const feuille = page.getByRole('dialog');
  expect(await feuille.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
});

test('ne parle pas de prélèvement quand l’épargne disponible suffit', async ({ page }) => {
  await remplirParcours(page);
  await choisir(page, 'Oui');
  const achat = await achatDetaille(page);
  await expect(achat.getByText('Apport', { exact: true })).toBeVisible();
  await expect(achat.getByText(/prélevée|Reconstitution/)).toHaveCount(0);
});

test('dit qu’une reconstitution n’aboutit pas avant la retraite', async ({ page }) => {
  await remplirParcours(page, [['Deux personnes', '58'], ['3000', '2800'], ['30%'], ['60000', '15000'], ['1300'], ['Moyenne nationale', '60'], ['Non'], ['Non'], ['2800']]);
  await saisirApport(page, '60000');
  await choisir(page, 'Oui');
  const achat = await achatDetaille(page);
  await expect(achat.locator('dt', { hasText: 'Reconstitution' }).locator('+ dd')).toHaveText('Inachevée à la retraite');
});

test('dit de combien l’apport dépasse l’épargne totale quand l’épargne de précaution ne suffit pas', async ({ page }) => {
  await remplirParcours(page);
  await saisirApport(page, '65000');
  await choisir(page, 'Oui');
  await onglet(page, 'Synthèse').click();
  await expect(nonValides(page)).toContainText('Votre apport dépasse votre épargne totale de 5k€');
});

test('explique la règle choisie dans le parcours guidé et la garde après rechargement', async ({ page }) => {
  await remplirParcours(page);
  await choisir(page, 'Oui');
  await page.reload();
  await onglet(page, 'Saisie').click();
  await expect(option(page)).toHaveValue('oui');
  await precaution(page).fill('');
  await page.getByRole('button', { name: 'Reprendre le parcours guidé' }).click();
  const reponse = page.getByRole('textbox', { name: 'Quelle épargne de précaution gardez-vous\u202f?' });
  await expect(reponse).toHaveAccessibleDescription(/complète l’apport du seul montant manquant.*avant tout nouveau placement/);
  await expect(reponse).not.toHaveAccessibleDescription(/ni utilisée comme apport/);
});

test('rend possible un achat dont l’épargne disponible ne couvre pas les frais, sans apport saisi', async ({ page }) => {
  await remplirParcours(page, [['Deux personnes', '32'], ['3000', '2800'], ['30%'], ['40000', '35000'], ['2400'], ['Moyenne nationale', '60'], ['Non'], ['Non'], ['2800']]);
  await expect(nonValides(page)).toContainText('Votre apport ne couvre pas les frais d’achat');
  await choisir(page, 'Oui');
  const achat = await achatDetaille(page);
  await expect(achat.getByText('Épargne de précaution prélevée')).toBeVisible();
  await expect(nonValides(page)).toHaveCount(0);
});
