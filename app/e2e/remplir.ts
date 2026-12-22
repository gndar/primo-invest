import { expect, type Locator, type Page } from '@playwright/test';

type Reponse = readonly ['nombre', string] | readonly ['choix', string];

const PARCOURS: readonly Reponse[] = [
  ['choix', 'Deux personnes'],
  ['nombre', '32'],
  ['nombre', '3000'],
  ['nombre', '2800'],
  ['choix', '30%'],
  ['nombre', '60000'],
  ['nombre', '15000'],
  ['nombre', '2400'],
  ['nombre', '2800'],
  ['choix', 'Moyenne nationale'],
  ['nombre', '60'],
];

export const GROS_MONTANTS: readonly Reponse[] = [
  ['choix', 'Deux personnes'],
  ['nombre', '32'],
  ['nombre', '40000'],
  ['nombre', '30000'],
  ['choix', '30%'],
  ['nombre', '3000000'],
  ['nombre', '15000'],
  ['nombre', '25000'],
  ['nombre', '2800'],
  ['choix', 'Moyenne nationale'],
  ['nombre', '60'],
];

export const onglet = (page: Page, nom: string) => page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: nom });

export async function repondre(page: Page, rang: number, [type, valeur]: Reponse) {
  await expect(page.getByText(`${rang}/11`).or(page.getByText(`${rang}/10`))).toBeVisible();
  if (type === 'choix') return page.getByRole('button', { name: valeur, exact: true }).click();
  await page.getByRole('main').getByRole('textbox').fill(valeur);
  await page.getByRole('button', { name: /^(Continuer|Voir la synthèse)$/ }).click();
}

export async function commencer(page: Page, adresse = '/') {
  await page.goto(adresse);
  await page.getByRole('button', { name: 'Commencer', exact: true }).click();
}

export async function remplirParcours(page: Page, reponses = PARCOURS) {
  await commencer(page);
  for (const [i, r] of reponses.entries()) await repondre(page, i + 1, r);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthèse');
}

export const section = (page: Page, nom: string) => page.getByRole('main').getByRole('radio', { name: nom });

const remplir = async (groupe: Locator, valeurs: Readonly<Record<string, string>>) => {
  for (const [nom, valeur] of Object.entries(valeurs)) await groupe.getByRole('textbox', { name: nom, exact: true }).fill(valeur);
};

const avances = (groupe: Locator) => groupe.getByRole('button', { name: 'Paramètres avancés' }).click();

export async function remplirSaisie(page: Page) {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  const menage = page.getByRole('region', { name: 'Ménage' });
  await avances(menage);
  await remplir(menage, { 'Durée de la retraite': '25' });
  await section(page, 'Logement').check();
  const acquisition = page.getByRole('region', { name: 'Logement à acquérir' });
  await remplir(acquisition, { 'Prix d’achat': '280000', 'Loyer du même logement': '1100', Apport: '40000' });
  await avances(acquisition);
  await remplir(acquisition, { 'Taxe foncière': '1300' });
  const suivant = page.getByRole('region', { name: 'Logement à la retraite' });
  await remplir(suivant, { Surface: '75', 'Âge au déménagement': '40', 'Prix d’achat': '320000', 'Loyer du même logement': '1250' });
  await avances(suivant);
  await remplir(suivant, { 'Taxe foncière': '1450' });
  await section(page, 'Locatifs').check();
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  await page.getByRole('textbox', { name: 'Nom' }).fill('Studio');
  const studio = page.getByRole('region', { name: 'Studio' });
  await studio.getByRole('combobox', { name: 'Ville type' }).selectOption('Moyenne nationale');
  await remplir(studio, { Surface: '25', 'Prix d’achat': '150000', 'Loyer perçu': '700', Apport: '20000' });
  await avances(studio);
  await remplir(studio, { 'Taxe foncière': '800' });
}

export async function ouvrirOnglet(page: Page, nom: string) {
  await remplirSaisie(page);
  await onglet(page, nom).click();
  await page.evaluate(() => document.fonts.ready);
}

export async function imposerStagnation(page: Page, debut: number, duree: number) {
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
  await feuille.getByRole('combobox', { name: 'Type' }).selectOption('Stagnation');
  await feuille.getByRole('combobox', { name: 'Durée de la stagnation' }).selectOption(String(duree));
  await feuille.getByRole('combobox', { name: 'Début de la stagnation' }).selectOption(String(debut));
  await page.keyboard.press('Escape');
  await expect(feuille).toBeHidden();
}
