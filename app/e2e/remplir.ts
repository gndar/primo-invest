import { expect, type Locator, type Page } from '@playwright/test';

type Ecran = readonly string[];

const PARCOURS: readonly Ecran[] = [['Deux personnes', '32'], ['3000', '2800'], ['30%'], ['60000', '15000'], ['2400'], ['Moyenne nationale', '60'], ['Non'], ['Non'], ['2800']];

export const PARCOURS_SEUL: readonly Ecran[] = [['Une personne', '32'], ['3000'], ['30%'], ['60000', '15000'], ['2400'], ['Lyon', '60'], ['Non'], ['Non'], ['2800']];

export const GROS_MONTANTS: readonly Ecran[] = [['Deux personnes', '32'], ['40000', '30000'], ['30%'], ['3000000', '15000'], ['25000'], ['Moyenne nationale', '60'], ['Non'], ['Non'], ['2800']];

export const onglet = (page: Page, nom: string) => page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: nom });

export const avancer = (page: Page) => page.getByRole('main').getByRole('button', { name: /^(Continuer|Voir la synthèse)$/ });

export async function saisir(page: Page, reponses: Ecran) {
  const form = page.getByRole('form');
  let nombres = 0;
  for (const r of reponses) {
    if (/^\d+$/.test(r)) await form.getByRole('textbox').nth(nombres++).fill(r);
    else if ((await form.getByRole('combobox').count()) > 0) await form.getByRole('combobox').selectOption(r);
    else await form.getByRole('button', { name: r, exact: true }).click();
  }
}

export const estAuRang = (page: Page, rang: number) => expect(page.getByText(new RegExp(`^${rang}/\\d+$`))).toBeVisible();

export async function repondre(page: Page, rang: number, reponses: Ecran) {
  await estAuRang(page, rang);
  await saisir(page, reponses);
  if (reponses.length > 1 || /^(\d+$|Pour )/.test(reponses[0]!)) await avancer(page).click();
}

export async function repondreAuxEcrans(page: Page, reponses: readonly Ecran[]) {
  for (const [i, r] of reponses.entries()) await repondre(page, i + 1, r);
}

export async function commencer(page: Page, adresse = '/') {
  await page.goto(adresse);
  await page.getByRole('button', { name: 'Commencer', exact: true }).click();
}

export async function remplirParcours(page: Page, reponses = PARCOURS) {
  await commencer(page);
  await repondreAuxEcrans(page, reponses);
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
  const depart = page.getByRole('region', { name: 'Départ' });
  await depart.getByRole('combobox', { name: 'Départ prévu' }).selectOption('Oui');
  await depart.getByRole('combobox', { name: 'Ville' }).selectOption('Rennes');
  await remplir(depart, { Surface: '75', 'Âge au départ': '40', 'Prix d’achat': '320000', 'Loyer du même logement': '1250' });
  await avances(depart);
  await remplir(depart, { 'Taxe foncière': '1450' });
  await section(page, 'Locatifs').check();
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  await page.getByRole('textbox', { name: 'Nom' }).fill('Studio');
  const studio = page.getByRole('region', { name: 'Studio' });
  await studio.getByRole('combobox', { name: 'Ville type' }).selectOption('Moyenne nationale');
  await remplir(studio, { Surface: '25', 'Prix d’achat': '150000', 'Loyer perçu': '700', Apport: '20000' });
  await avances(studio);
  await remplir(studio, { 'Taxe foncière': '800' });
}

export async function permettreDeuxPrets(page: Page) {
  await section(page, 'Ménage').check();
  await remplir(page.getByRole('region', { name: 'Ménage' }), { 'Premier revenu avant impôt': '4500', 'Budget logement et épargne': '3000' });
}

export async function prevoirPlusGrand(page: Page) {
  await section(page, 'Logement').check();
  const plusGrand = page.getByRole('region', { name: 'Logement plus grand' });
  await plusGrand.getByRole('combobox', { name: 'Logement plus grand prévu' }).selectOption('Oui');
  await remplir(plusGrand, { Surface: '90', 'Âge au déménagement': '45', 'Prix d’achat': '350000', 'Loyer du même logement': '1400' });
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

export const RETOUR = 'Je pars, je reviens à la retraite';
export const DEFINITIF = 'Je pars pour de bon';
export const PLUS_VALUE = 'Plus-value';

export const choixDuGroupe = (page: Page) => page.getByRole('combobox', { name: 'Grouper par', exact: true });
