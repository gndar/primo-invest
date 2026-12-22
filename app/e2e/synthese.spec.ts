import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { choixDuGroupe, ouvrirOnglet, RETOUR } from './remplir';
import { animationsFinies, bords, debordement, ecart, positionDeLAnnee, proprietesAnimees, quitterLeGraphique, survolerLeGraphique, textesSous12px } from './outils';

const HORIZON = 2058;
const PERIODE = { debut: 2027, fin: 2083 };
const SCENARIOS = [
  'Rester locataire',
  'Acheter et y vivre',
  'Locataire + bien locatif',
  'Louer puis acheter',
  'Investir avant d’habiter',
  'Résidence principale puis locatif',
];
const COURBES_MAX = 3;
const MONTANT = /^−?\d+(,\d+)?[kM]?€$/;

const ouvrir = (page: Page) => ouvrirOnglet(page, 'Synthèse');

const classement = (page: Page) => page.getByRole('list', { name: 'Scénarios' });
const ligne = (page: Page, nom: string) => classement(page).getByRole('button', { name: new RegExp(`^\\d\\s*${nom.replace(/[+]/g, '\\+')}`) });
const carte = (page: Page) => page.getByRole('region', { name: /^Meilleur scénario pour/ });
const avertissement = (zone: Page | Locator) => zone.getByText('L’argent dépensé à la retraite n’est pas compté.').filter({ visible: true });
const legendeCourbes = (page: Page) => page.getByRole('list', { name: 'Courbes affichées' });


test('affiche le meilleur scénario la dernière année d’activité', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthèse');
  await expect(carte(page)).toContainText(`Meilleur scénario pour ${HORIZON}`);
  await expect(page.getByLabel('Horizon')).toHaveValue(String(HORIZON));
  await expect(page.getByText(/avant la retraite/)).toHaveCount(0);
  const premier = classement(page).getByRole('listitem').first();
  const nom = await premier.locator('[data-nom]').innerText();
  const valeur = await premier.locator('[data-valeur]').innerText();
  expect(SCENARIOS).toContain(nom);
  expect(valeur.replace(/\u202f/g, '')).toMatch(MONTANT);
  await expect(carte(page).locator('[data-nom]')).toHaveText(nom);
  await expect(carte(page).locator('[data-valeur]')).toHaveText(valeur);
  await expect(page.getByText(/écart|référence|bascule|simulation indicative/i)).toHaveCount(0);
});

test('classe les scénarios à l’horizon choisi', async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel('Horizon').fill('2037');
  await expect(carte(page)).toContainText('Meilleur scénario pour 2037');
  await expect(page.getByRole('region', { name: 'Classement en 2037' })).toBeVisible();
  await expect(page.getByText('Patrimoine net liquidable en 2037')).toBeVisible();
});

test('dit que l’argent dépensé à la retraite n’est pas compté dès que l’horizon l’atteint @largeurs', async ({ page }) => {
  await ouvrir(page);
  const horizon = page.getByLabel('Horizon');
  await expect(avertissement(page)).toHaveCount(0);
  await horizon.fill(String(HORIZON + 1));
  await expect(avertissement(page)).toHaveCount(1);
  await expect(horizon).toHaveAccessibleDescription('L’argent dépensé à la retraite n’est pas compté.');
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  await horizon.fill(String(HORIZON));
  await expect(avertissement(page)).toHaveCount(0);
});

async function lireDeuxAnnees(page: Page, zone: Locator) {
  const figure = zone.locator('figure');
  const lire = async (annee: number) => {
    const { x, y } = await positionDeLAnnee(figure, annee, PERIODE);
    await page.mouse.move(x, y);
    await expect(zone.getByRole('heading', { name: `Patrimoine net liquidable en ${annee}` })).toBeVisible();
    return bords(figure);
  };
  const activite = await lire(HORIZON - 5);
  await expect(avertissement(zone)).toHaveCount(0);
  const retraite = await lire(HORIZON + 12);
  await expect(avertissement(zone)).toHaveCount(1);
  expect(retraite).toEqual(activite);
}

test('prévient aussi quand une année de retraite est lue sur la courbe, sans déplacer le graphique @largeurs', async ({ page }) => {
  await ouvrir(page);
  await lireDeuxAnnees(page, page.getByRole('region', { name: /^Patrimoine net liquidable en/ }));
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
});

test('prévient dans le détail quand l’année lue ou l’horizon est à la retraite @largeurs', async ({ page }) => {
  await ouvrir(page);
  const feuille = page.getByRole('dialog', { name: SCENARIOS[1]! });
  const detailler = () => page.getByRole('button', { name: `Détail\u202f: ${SCENARIOS[1]}` }).click();
  await detailler();
  await animationsFinies(page);
  await lireDeuxAnnees(page, feuille.getByRole('region', { name: /^Patrimoine net liquidable en/ }));
  await page.keyboard.press('Escape');
  await expect(feuille).toBeHidden();
  await page.getByLabel('Horizon').fill(String(HORIZON + 12));
  await detailler();
  await expect(avertissement(feuille)).toHaveCount(1);
});

test('compare les scénarios pendant la retraite', async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel('Horizon').fill('2070');
  await expect(carte(page)).toContainText('Meilleur scénario pour 2070');
  await expect(page.getByText('Patrimoine net liquidable en 2070')).toBeVisible();
  const valeur = await carte(page).locator('[data-valeur]').innerText();
  expect(valeur.replace(/\u202f/g, '')).toMatch(MONTANT);
});

test('passe des euros constants aux euros courants', async ({ page }) => {
  await ouvrir(page);
  const lire = async () => Number((await carte(page).locator('[data-valeur]').getAttribute('data-valeur')) ?? NaN);
  const constants = await lire();
  await page.getByRole('radio', { name: '€ courants' }).check();
  await expect.poll(lire).toBeGreaterThan(constants);
});

test('aligne au pixel près les colonnes de la carte, du classement et de la légende @largeurs', async ({ page }) => {
  await ouvrir(page);
  const ligneHypotheses = page.getByRole('button', { name: /^Hypothèses de marché/ });
  const valeurHypotheses = (await bords(ligneHypotheses.locator('[data-valeur-liste]')))[0]!;
  const lignesValeurs = await bords(page.locator('[data-liste] [data-valeur]'));
  expect(lignesValeurs.length).toBeGreaterThanOrEqual(4);
  expect(ecart([...lignesValeurs.map((r) => r.right), valeurHypotheses.right])).toBe(0);

  const chevrons = await bords(page.locator('main [data-chevron] svg'));
  expect(chevrons.length).toBe(SCENARIOS.length + 2);
  expect(ecart(chevrons.map((r) => r.left))).toBe(0);

  const noms = await bords(classement(page).locator('[data-nom]'));
  const barres = await bords(classement(page).locator('[data-barre]'));
  const legende = await bords(page.locator('[data-parts]'));
  const nomsCourbes = await bords(legendeCourbes(page).locator('[data-nom]'));
  expect(ecart([...noms, ...barres, ...legende, ...nomsCourbes].map((r) => r.left))).toBe(0);
  const valeursClassement = await bords(classement(page).locator('[data-valeur]'));
  barres.forEach((b, i) => expect(Math.abs(b.right - valeursClassement[i]!.right)).toBe(0));

  const cle = (await bords(page.locator('[data-cle]')))[0]!;
  const hypotheses = (await bords(ligneHypotheses))[0]!;
  expect(Math.abs(cle.left - hypotheses.left)).toBe(0);
});

test('ajoute ou retire une courbe d’un toucher court, trois au plus', async ({ page }) => {
  await ouvrir(page);
  const courbes = page.locator('main figure .recharts-line');
  await expect(courbes).toHaveCount(COURBES_MAX);
  const ids = await classement(page)
    .locator('li[data-id]')
    .evaluateAll((lignes) => lignes.map((l) => (l as HTMLElement).dataset.id ?? ''));
  const achat = ligne(page, ids[1]!);
  await expect(achat).toHaveAttribute('aria-pressed', 'true');
  await achat.click();
  await expect(achat).toHaveAttribute('aria-pressed', 'false');
  await expect(courbes).toHaveCount(COURBES_MAX - 1);
  await expect(legendeCourbes(page).getByRole('listitem')).toHaveCount(COURBES_MAX - 1);
  await ligne(page, ids[2]!).click();
  await expect(courbes).toHaveCount(1);
  const seule = ligne(page, ids[0]!);
  await seule.click();
  await expect(seule).toHaveAttribute('aria-pressed', 'true');
  await expect(courbes).toHaveCount(1);
  await achat.click();
  await ligne(page, ids[2]!).click();
  await ligne(page, ids[3]!).click();
  await expect(ligne(page, ids[3]!)).toHaveAttribute('aria-pressed', 'true');
  await expect(courbes).toHaveCount(COURBES_MAX);
  await expect(classement(page).locator('[aria-pressed="true"]')).toHaveCount(COURBES_MAX);
  await expect(legendeCourbes(page).getByRole('listitem')).toHaveCount(COURBES_MAX);
});

test('centre le repère coloré sur la ligne sélectionnée', async ({ page }) => {
  await ouvrir(page);
  const choisies = await classement(page)
    .locator('li[data-id]')
    .evaluateAll((lignes, n) => lignes.slice(0, n).map((l) => (l as HTMLElement).dataset.id ?? ''), COURBES_MAX);
  expect(choisies).toHaveLength(COURBES_MAX);
  for (const nom of choisies) {
    const l = ligne(page, nom);
    const [repere] = await bords(l.locator('[data-repere]'));
    const [rang] = await bords(l.locator('[data-rang]'));
    expect(repere, nom).toBeDefined();
    expect(Math.abs((repere!.top + repere!.bottom) / 2 - (rang!.top + rang!.bottom) / 2), nom).toBe(0);
  }
});

test('détaille la barre au survol et atténue les autres lignes, sans infobulle', async ({ page }) => {
  await ouvrir(page);
  const parts = page.locator('[data-parts]');
  await expect(parts).toHaveText('LiquideImmobilier');
  const achat = classement(page).locator(`li[data-id="${SCENARIOS[1]}"]`);
  const autre = classement(page).locator(`li[data-id="${SCENARIOS[0]}"]`);
  await ligne(page, SCENARIOS[1]!).hover();
  await expect(parts).toHaveText(/^Liquide\d.*€Immobilier−?\d.*€$/);
  await expect.poll(() => autre.evaluate((e) => getComputedStyle(e).opacity)).toBe('0.5');
  await expect.poll(() => achat.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await expect(page.locator('[role="tooltip"], .recharts-tooltip-wrapper')).toHaveCount(0);
  await page.mouse.move(0, 0);
  await expect(parts).toHaveText('LiquideImmobilier');
});

test('détaille la barre pendant un appui au doigt', async ({ page }) => {
  await ouvrir(page);
  const parts = page.locator('[data-parts]');
  const l = ligne(page, SCENARIOS[0]!);
  await l.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true });
  await expect(parts).toHaveText(/^Liquide\d.*€Immobilier.*€$/);
  await l.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true });
  await expect(parts).toHaveText('LiquideImmobilier');
});

test('lit la courbe au survol et revient à l’horizon en la quittant', async ({ page }) => {
  await ouvrir(page);
  const legende = page.getByText(/^Patrimoine net liquidable en \d{4}$/);
  await expect(legende).toHaveText(`Patrimoine net liquidable en ${HORIZON}`);
  const valeur = legendeCourbes(page).locator('[data-valeur]').first();
  const avant = await valeur.innerText();
  const figure = page.locator('main figure');
  await survolerLeGraphique(page, figure);
  await expect(legende).not.toHaveText(`Patrimoine net liquidable en ${HORIZON}`);
  await expect(valeur).not.toHaveText(avant);
  await quitterLeGraphique(page, figure);
  await expect(legende).toHaveText(`Patrimoine net liquidable en ${HORIZON}`);
  await expect(valeur).toHaveText(avant);
});

test('ouvre la feuille de détail d’un scénario', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: `Détail\u202f: ${SCENARIOS[1]}` }).click();
  const feuille = page.getByRole('dialog', { name: SCENARIOS[1]! });
  await expect(feuille).toBeVisible();
  await expect(feuille.locator('.recharts-area')).toHaveCount(2);
  for (const titre of [`Résultats en ${HORIZON}`, 'Chronologie', 'Achat en 2027\u202f: Résidence principale', 'Placements']) {
    await expect(feuille.getByRole('heading', { level: 3, name: titre })).toBeVisible();
  }
  await expect(feuille.getByText('Patrimoine net liquidable', { exact: true })).toBeVisible();
  await expect(feuille.getByText('Mensualité avec assurance').first()).toBeVisible();
  const debord = await feuille.evaluate((d) => d.scrollWidth - d.clientWidth);
  expect(debord).toBe(0);
  await page.keyboard.press('Escape');
  await expect(feuille).toBeHidden();
});

test('choisit le profil d’hypothèses', async ({ page }) => {
  await ouvrir(page);
  const ligneHypotheses = page.getByRole('button', { name: /^Hypothèses de marché/ });
  await expect(ligneHypotheses).toContainText('Prudent');
  const avant = await carte(page).locator('[data-valeur]').innerText();
  await ligneHypotheses.click();
  await page.getByRole('dialog', { name: 'Hypothèses de marché' }).getByRole('radio', { name: 'Pessimiste' }).check();
  await page.keyboard.press('Escape');
  await expect(ligneHypotheses).toContainText('Pessimiste');
  await expect(carte(page).locator('[data-valeur]')).not.toHaveText(avant);
});

test('ne déborde pas et n’écrit aucun texte sous 12px @largeurs', async ({ page }) => {
  await ouvrir(page);
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  expect(await textesSous12px(page)).toBe(0);
});

test('anime barres et feuille selon la charte', async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel('Horizon').fill('2040');
  const barres = (await proprietesAnimees(page)).filter((k) => k === 'inlineSize' || k === 'width').length;
  expect(barres).toBeGreaterThan(0);
  await page.getByRole('button', { name: `Détail\u202f: ${SCENARIOS[0]}` }).click();
  const proprietes = await proprietesAnimees(page);
  expect(proprietes).toContain('translate');
});

test('coupe le mouvement quand il est réduit @reduce', async ({ page }) => {
  await ouvrir(page);
  await page.getByLabel('Horizon').fill('2040');
  await ligne(page, SCENARIOS[0]!).click();
  const mouvements = (await proprietesAnimees(page)).filter((k) => ['translate', 'inlineSize', 'width'].includes(k));
  expect(mouvements).toEqual([]);
  await page.getByRole('button', { name: `Détail\u202f: ${SCENARIOS[0]}` }).click();
  const feuille = await proprietesAnimees(page);
  expect(feuille).not.toContain('translate');
  expect(feuille).toContain('opacity');
  const transition = await page.locator('[data-liste] > li').first().evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(transition).toBe('0s');
});

test('propose et classe tous les scénarios de « Je reste » d’une saisie complète', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByText(/non proposés|non valides/)).toHaveCount(0);
  await expect(classement(page).getByRole('listitem')).toHaveCount(SCENARIOS.length);
});

test('détaille l’achat, le départ, la mise en location et le retour', async ({ page }) => {
  await ouvrir(page);
  await choixDuGroupe(page).selectOption(RETOUR);
  await page.getByRole('button', { name: 'Détail\u202f: Acheter, louer mon logement, puis y revenir' }).click();
  const feuille = page.getByRole('dialog', { name: 'Acheter, louer mon logement, puis y revenir' });
  await expect(feuille.getByRole('region', { name: 'Chronologie' }).locator('dt, dd')).toHaveText([
    'Achat\u202f: Résidence principale',
    '2027',
    'Déménagement',
    '2035',
    'Mise en location\u202f: Résidence principale',
    '2035',
    'Plafond du PEA atteint',
    '2055',
    'Retour\u202f: Résidence principale',
    '2059',
    'Retraite',
    '2059',
  ]);
  await expect(feuille.getByRole('heading', { level: 3, name: /^Achat en/ })).toHaveText(['Achat en 2027\u202f: Résidence principale']);
  await expect(feuille.getByText('Loyer perçu en 1re année')).toBeVisible();
});

test('ne revend ni ne rachète rien dans « Acheter et y vivre », même avec un départ prévu', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: 'Détail\u202f: Acheter et y vivre' }).click();
  const chronologie = page.getByRole('dialog', { name: 'Acheter et y vivre' }).getByRole('region', { name: 'Chronologie' });
  await expect(chronologie.locator('dt')).toHaveText(['Achat\u202f: Résidence principale', 'Plafond du PEA atteint', 'Retraite']);
});
