import type { Locator, Page } from '@playwright/test';
import { euros, eurosCompacts } from '../src/format';
import { space } from '../src/tokens/tokens';
import { simulerExemple } from '../test/exemples';
import { expect, FROZEN_NOW, test } from './fixtures';
import { onglet, ouvrirOnglet } from './remplir';
import { bords, debordement, ecart, proprietesAnimees, quitterLeGraphique, survolerLeGraphique, textesSous12px } from './outils';

const DEPART = 2059;
const FIN = 2083;
const SCENARIOS = [
  'Rester locataire',
  'Acheter la résidence principale',
  'Locataire + bien locatif',
  'Louer puis acheter',
  'Investir avant d’habiter',
  'Résidence principale puis locatif',
  'Acheter puis louer la résidence principale',
  'Acheter puis redevenir locataire',
];
const COURBES_MAX = 3;
const resultatExemple = () => simulerExemple(FROZEN_NOW.getFullYear(), 'prudent').resultat;
const MOYENNE_MENSUELLE = 'Moyenne mensuelle en euros constants';
const PAR_MOIS = /^−?\d{1,3}( \d{3})*€\/mois$/;

const ouvrir = (page: Page) => ouvrirOnglet(page, 'Retraite');

const sansFines = (t: string) => t.replace(/[\u202f\u00a0]/g, ' ');
const classement = (page: Page) => page.getByRole('list', { name: 'Scénarios' });
const ligne = (page: Page, nom: string) => classement(page).getByRole('button', { name: new RegExp(`^\\d\\s*${nom.replace(/[+]/g, '\\+')}`) });
const carte = (page: Page) => page.getByRole('region', { name: 'Meilleur reste à vivre à la retraite' });
const ligneMode = (page: Page) => page.getByRole('button', { name: /^Mode/ });
const legendeCourbes = (page: Page) => page.getByRole('list', { name: 'Courbes affichées' });
const legendeCapital = (page: Page) => page.getByRole('heading', { name: /^Capital restant en \d{4}$/ });

test('affiche le meilleur reste à vivre à la retraite en euros par mois', async ({ page }) => {
  await ouvrir(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Retraite');
  await expect(carte(page)).toContainText('Meilleur reste à vivre à la retraite');
  const premier = classement(page).getByRole('listitem').first();
  const nom = await premier.locator('[data-nom]').innerText();
  const valeur = await premier.locator('[data-valeur]').innerText();
  expect(SCENARIOS).toContain(nom);
  expect(sansFines(valeur)).toMatch(PAR_MOIS);
  await expect(carte(page).locator('[data-nom]')).toHaveText(nom);
  await expect(carte(page).locator('[data-valeur]')).toHaveText(valeur);
  await expect(page.getByText(MOYENNE_MENSUELLE, { exact: true })).toBeVisible();
  await expect(page.getByText(/revenu de retraite|écart|référence|bascule|simulation indicative/i)).toHaveCount(0);
});

test('classe par reste à vivre avec des barres dont les parts ont la longueur des montants', async ({ page }) => {
  await ouvrir(page);
  await expect(page.locator('[data-parts]')).toHaveText('PensionRevenu du patrimoineLoyers netsCoût du logement');
  const valeurs = await classement(page).locator('[data-valeur]').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-valeur'))));
  expect(valeurs).toHaveLength(SCENARIOS.length);
  expect([...valeurs].sort((a, b) => b - a)).toEqual(valeurs);
  const lignes = resultatExemple().scenarios.flatMap((s) => (s.faisable && s.retraite ? [s.retraite.resteAVivre] : []));
  const largeur = async (barre: Locator, i: number) => (await barre.locator('> span').nth(i).boundingBox())!.width;
  const barres = await classement(page).locator('[data-barre]').all();
  const totaux = await classement(page).locator('[data-valeur]').evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-valeur'))));
  for (const [k, barre] of barres.entries()) {
    await expect(barre.locator('> span')).toHaveCount(4);
    const r = lignes.find((x) => x.total === totaux[k])!;
    const echelle = (await largeur(barre, 0)) / r.pension;
    expect(Math.abs((await largeur(barre, 1)) - Math.max(0, r.revenuPatrimoine) * echelle)).toBeLessThan(1);
    expect(Math.abs((await largeur(barre, 3)) - (r.coutLogement + Math.max(0, -r.loyersNets)) * echelle)).toBeLessThan(1);
  }
});

test('change le mode, l’âge de départ et la durée dans la feuille Mode', async ({ page }) => {
  await ouvrir(page);
  await expect(ligneMode(page)).toContainText('Rente');
  const avant = await carte(page).locator('[data-valeur]').innerText();
  await ligneMode(page).click();
  const feuille = page.getByRole('dialog', { name: 'Mode' });
  await feuille.getByRole('radio', { name: 'Capital préservé' }).check();
  await expect(feuille.getByText(`64\u00a0ans, départ en ${DEPART}`)).toBeVisible();
  const age = feuille.getByRole('slider', { name: 'Âge de départ' });
  await expect(age).toHaveAttribute('min', '55');
  await expect(age).toHaveAttribute('max', '70');
  await age.fill('67');
  await expect(feuille.getByText('67\u00a0ans, départ en 2062')).toBeVisible();
  await feuille.getByRole('slider', { name: 'Durée de la retraite' }).fill('20');
  await expect(feuille.getByText('20\u00a0ans', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(feuille).toBeHidden();
  await expect(ligneMode(page)).toContainText('Capital préservé');
  await expect(carte(page).locator('[data-valeur]')).not.toHaveText(avant);
  await expect(legendeCapital(page)).toHaveText('Capital restant en 2062');
  await page.getByRole('navigation', { name: 'Navigation principale' }).getByRole('button', { name: 'Synthèse' }).click();
  await expect(page.getByLabel('Horizon')).toHaveValue('2062');
});

test('aligne au pixel près les colonnes de la carte, du classement et de la légende @largeurs', async ({ page }) => {
  await ouvrir(page);
  const valeurMode = (await bords(ligneMode(page).locator('[data-valeur-liste]')))[0]!;
  const lignesValeurs = await bords(page.locator('[data-liste] [data-valeur]'));
  expect(lignesValeurs.length).toBeGreaterThanOrEqual(4);
  expect(ecart([...lignesValeurs.map((r) => r.right), valeurMode.right])).toBe(0);

  const chevrons = await bords(page.locator('main [data-chevron] svg'));
  expect(chevrons.length).toBe(SCENARIOS.length + 1);
  expect(ecart(chevrons.map((r) => r.left))).toBe(0);

  const noms = await bords(classement(page).locator('[data-nom]'));
  const barres = await bords(classement(page).locator('[data-barre]'));
  const legende = await bords(page.locator('[data-parts]'));
  const nomsCourbes = await bords(legendeCourbes(page).locator('[data-nom]'));
  expect(ecart([...noms, ...barres, ...legende, ...nomsCourbes].map((r) => r.left))).toBe(0);
  const valeursClassement = await bords(classement(page).locator('[data-valeur]'));
  barres.forEach((b, i) => expect(Math.abs(b.right - valeursClassement[i]!.right)).toBe(0));

  const cle = (await bords(page.locator('[data-cle]')))[0]!;
  const mode = (await bords(ligneMode(page)))[0]!;
  expect(Math.abs(cle.left - mode.left)).toBe(0);
});

test('range la légende du reste à vivre sur une ligne ou en deux lignes de deux, au repos et au survol @largeurs', async ({ page }) => {
  await ouvrir(page);
  const parts = page.locator('[data-parts]');
  const parLigne = async () => {
    const hauts = (await bords(parts.locator('> *'))).map((r) => Math.round(r.top));
    return [...new Set(hauts)].map((haut) => hauts.filter((h) => h === haut).length).join(' + ');
  };
  expect(await parLigne()).toMatch(/^(4|2 \+ 2)$/);
  const auRepos = await bords(parts);
  await ligne(page, SCENARIOS[1]!).hover();
  await expect(parts).toContainText('€');
  expect(await parLigne()).toMatch(/^(4|2 \+ 2)$/);
  expect(await bords(parts)).toEqual(auRepos);
});

const montant = (t: string) => Number(sansFines(t).replace('−', '-').replace(/[^\d-]/g, ''));
const ECART_D_ARRONDI = 2.5;

test('additionne les quatre montants jusqu’au reste à vivre, dans la légende et dans le détail', async ({ page }) => {
  await ouvrir(page);
  for (const nom of SCENARIOS) {
    const total = montant(await ligne(page, nom).locator('[data-valeur]').innerText());
    await ligne(page, nom).hover();
    const montants = page.locator('[data-parts] [data-montant]');
    await expect(montants).toHaveCount(4);
    const legende = await montants.allInnerTexts();
    for (const t of legende) expect(sansFines(t), nom).toMatch(PAR_MOIS);
    expect(legende[3], nom).toMatch(/^−/);
    expect(Math.abs(legende.reduce((s, t) => s + montant(t), 0) - total), nom).toBeLessThanOrEqual(ECART_D_ARRONDI);
    await page.getByRole('button', { name: `Détail\u202f: ${nom}` }).click();
    const feuille = page.getByRole('dialog', { name: nom });
    const lignes = await feuille.getByRole('region', { name: MOYENNE_MENSUELLE }).getByRole('definition').allInnerTexts();
    expect(lignes.slice(0, 4), nom).toEqual(legende);
    expect(montant(lignes[4]!), nom).toBe(total);
    await page.keyboard.press('Escape');
    await expect(feuille).toBeHidden();
  }
});

test('sépare nettement la légende du reste à vivre de son sous-titre @largeurs', async ({ page }) => {
  await ouvrir(page);
  const [sousTitre] = await bords(page.getByText(MOYENNE_MENSUELLE, { exact: true }));
  const [legende] = await bords(page.locator('[data-parts]'));
  expect(legende!.top - sousTitre!.bottom).toBe(space[6]);
});

const textesHorsDeLaPart = (parts: Element[]) =>
  parts
    .filter((part) => {
      const cadre = part.getBoundingClientRect();
      const texte = document.createRange();
      texte.selectNodeContents(part);
      const montant = part.querySelector('[data-montant]')!;
      const libelle = montant.previousElementSibling!.getBoundingClientRect();
      const deborde = [...texte.getClientRects()].some((r) => r.left < cadre.left - 0.5 || r.right > cadre.right + 0.5 || r.bottom > cadre.bottom + 0.5);
      return deborde || libelle.bottom > montant.getBoundingClientRect().top + 0.5;
    })
    .map((part) => part.textContent);

test('affiche la légende du reste à vivre à 320px sans chevauchement ni déplacement pendant l’appui', async ({ page }) => {
  await ouvrir(page);
  await page.setViewportSize({ width: 320, height: 844 });
  const parts = page.locator('[data-parts] > *');
  const positions = async () => [await bords(parts), await bords(classement(page).getByRole('listitem'))];
  const auRepos = await positions();
  for (const nom of SCENARIOS) {
    const l = ligne(page, nom);
    await l.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true });
    await expect(parts.nth(1)).toHaveText(/\/mois$/);
    expect(await positions(), nom).toEqual(auRepos);
    expect(await parts.evaluateAll(textesHorsDeLaPart), nom).toEqual([]);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
    await l.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true });
    await expect(parts.nth(1)).toHaveText('Revenu du patrimoine');
  }
});

test('ajoute ou retire une courbe du capital d’un toucher court', async ({ page }) => {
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
  const autre = classement(page).locator(`li[data-id="${SCENARIOS[0]}"]`);
  await ligne(page, SCENARIOS[1]!).hover();
  await expect(parts).toHaveText(/^Pension\d[^€]*€\/moisRevenu du patrimoine−?\d[^€]*€\/moisLoyers nets−?\d[^€]*€\/moisCoût du logement−\d[^€]*€\/mois$/);
  await expect.poll(() => autre.evaluate((e) => getComputedStyle(e).opacity)).toBe('0.5');
  await expect(page.locator('[role="tooltip"], .recharts-tooltip-wrapper')).toHaveCount(0);
  await page.mouse.move(0, 0);
  await expect(parts).toHaveText('PensionRevenu du patrimoineLoyers netsCoût du logement');
});

test('détaille la barre pendant un appui au doigt', async ({ page }) => {
  await ouvrir(page);
  const parts = page.locator('[data-parts]');
  const l = ligne(page, SCENARIOS[0]!);
  await l.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true });
  await expect(parts).toHaveText(/^Pension\d[^€]*€\/moisRevenu du patrimoine−?\d[^€]*€\/moisLoyers nets−?\d[^€]*€\/moisCoût du logement−\d[^€]*€\/mois$/);
  await l.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true });
  await expect(parts).toHaveText('PensionRevenu du patrimoineLoyers netsCoût du logement');
});

test('lit la courbe du capital au survol et revient au départ en la quittant', async ({ page }) => {
  await ouvrir(page);
  await expect(legendeCapital(page)).toHaveText(`Capital restant en ${DEPART}`);
  const valeur = legendeCourbes(page).locator('[data-valeur]').first();
  const avant = await valeur.innerText();
  const figure = page.locator('main figure');
  await survolerLeGraphique(page, figure);
  await expect(legendeCapital(page)).not.toHaveText(`Capital restant en ${DEPART}`);
  await expect(valeur).not.toHaveText(avant);
  await quitterLeGraphique(page, figure);
  await expect(legendeCapital(page)).toHaveText(`Capital restant en ${DEPART}`);
  await expect(valeur).toHaveText(avant);
});

test('affiche dans la part loyers nets la valeur du moteur pour le bien loué', async ({ page }) => {
  await ouvrir(page);
  const { resultat } = simulerExemple(FROZEN_NOW.getFullYear(), 'prudent');
  const locatif = resultat.scenarios.find((s) => s.nom === SCENARIOS[2]);
  if (!locatif?.faisable || !locatif.retraite) throw new Error(SCENARIOS[2]);
  const attendu = euros(locatif.retraite.resteAVivre.loyersNets);
  expect(locatif.retraite.resteAVivre.loyersNets).toBeGreaterThan(0);
  await ligne(page, SCENARIOS[2]!).hover();
  await expect(page.locator('[data-parts]')).toHaveText(new RegExp(`Loyers nets${attendu}/moisCoût du logement`));
  await page.getByRole('button', { name: `Détail\u202f: ${SCENARIOS[2]}` }).click();
  const feuille = page.getByRole('dialog', { name: SCENARIOS[2]! });
  await expect(feuille.getByText(`${attendu}/mois`, { exact: true }).first()).toBeVisible();
});

test('ouvre la feuille de détail du reste à vivre d’un scénario', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('button', { name: `Détail\u202f: ${SCENARIOS[1]}` }).click();
  const feuille = page.getByRole('dialog', { name: SCENARIOS[1]! });
  await expect(feuille).toBeVisible();
  await expect(feuille.getByRole('heading', { level: 3, name: MOYENNE_MENSUELLE, exact: true })).toBeVisible();
  for (const libelle of ['Pension', 'Revenu du patrimoine', 'Loyers nets', 'Coût du logement', 'Reste à vivre à la retraite']) {
    await expect(feuille.getByText(libelle, { exact: true })).toBeVisible();
  }
  expect(await feuille.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(feuille).toBeHidden();
});

test('ne déborde pas et n’écrit aucun texte sous 12px @largeurs', async ({ page }) => {
  await ouvrir(page);
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  expect(await textesSous12px(page)).toBe(0);
  await ligneMode(page).click();
  const feuille = page.getByRole('dialog', { name: 'Mode' });
  await expect(feuille).toBeVisible();
  expect(await feuille.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
});

test('anime feuille et barres selon la charte', async ({ page }) => {
  await ouvrir(page);
  await ligneMode(page).click();
  expect(await proprietesAnimees(page)).toContain('translate');
  await page.getByRole('dialog', { name: 'Mode' }).getByRole('radio', { name: 'Capital préservé' }).check();
  expect((await proprietesAnimees(page)).filter((k) => k === 'inlineSize' || k === 'width').length).toBeGreaterThan(0);
});

test('coupe le mouvement quand il est réduit @reduce', async ({ page }) => {
  await ouvrir(page);
  await ligneMode(page).click();
  const feuille = await proprietesAnimees(page);
  expect(feuille).not.toContain('translate');
  expect(feuille).toContain('opacity');
  await page.getByRole('dialog', { name: 'Mode' }).getByRole('radio', { name: 'Capital préservé' }).check();
  expect((await proprietesAnimees(page)).filter((k) => ['translate', 'inlineSize', 'width'].includes(k))).toEqual([]);
  const transition = await page.locator('[data-liste] > li').first().evaluate((e) => getComputedStyle(e).transitionDuration);
  expect(transition).toBe('0s');
});

const capitalDuMoteur = (nom: string, annee: number) => {
  const s = resultatExemple().scenarios.find((x) => x.nom === nom);
  const point = s?.faisable ? s.retraite?.trajectoire.find((p) => p.annee === annee) : undefined;
  if (!point) throw new Error(`${nom}\u202f: aucun capital en ${annee}`);
  return point.capital;
};

test('change l’unité du capital sans toucher au reste à vivre ni au classement', async ({ page }) => {
  await ouvrir(page);
  const legende = legendeCourbes(page).getByRole('listitem').first();
  const nom = await legende.locator('[data-nom]').innerText();
  const capital = capitalDuMoteur(nom, DEPART);
  const valeur = legende.locator('[data-valeur]');
  const axes = page.locator('main figure');
  const resteAVivre = async () => [await carte(page).innerText(), await classement(page).innerText()];
  const avant = await resteAVivre();
  const axesConstants = await axes.innerText();
  await expect(valeur).toHaveText(eurosCompacts(capital.constants));
  const sectionCapital = page.getByRole('region', { name: `Capital restant en ${DEPART}` });
  await sectionCapital.getByRole('radio', { name: '€ courants' }).check();
  await expect(valeur).toHaveText(eurosCompacts(capital.courants));
  await expect.poll(() => axes.innerText()).not.toBe(axesConstants);
  expect(await resteAVivre()).toEqual(avant);
  await expect(page.getByRole('main').getByText(/en (€|euros) constants/i)).toHaveCount(1);
});

test('affiche le capital du détail dans l’unité choisie', async ({ page }) => {
  await ouvrir(page);
  const nom = SCENARIOS[1]!;
  const [debut, fin] = [capitalDuMoteur(nom, DEPART), capitalDuMoteur(nom, FIN)];
  const feuille = page.getByRole('dialog', { name: nom });
  for (const unite of ['constants', 'courants'] as const) {
    await page.getByRole('radio', { name: `€ ${unite}` }).check();
    await page.getByRole('button', { name: `Détail\u202f: ${nom}` }).click();
    await expect(feuille.getByRole('region', { name: `Capital restant en € ${unite}` }).getByRole('definition')).toHaveText([euros(debut[unite]), euros(fin[unite])]);
    await expect(feuille.getByRole('heading', { name: MOYENNE_MENSUELLE, exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(feuille).toBeHidden();
  }
});

test('partage l’unité entre la Synthèse et la Retraite', async ({ page }) => {
  await ouvrir(page);
  await page.getByRole('radio', { name: '€ courants' }).check();
  await onglet(page, 'Synthèse').click();
  await expect(page.getByRole('radio', { name: '€ courants' })).toBeChecked();
  await page.getByRole('radio', { name: '€ constants' }).check();
  await onglet(page, 'Retraite').click();
  await expect(page.getByRole('radio', { name: '€ constants' })).toBeChecked();
});
