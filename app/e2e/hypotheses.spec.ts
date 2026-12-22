import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies, contrastesInsuffisants, debordement } from './outils';
import { onglet, ouvrirOnglet, remplirParcours, section } from './remplir';

const ouvrir = async (page: Page) => {
  await ouvrirOnglet(page, 'Synthèse');
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  await animationsFinies(page);
  return page.getByRole('dialog', { name: 'Hypothèses de marché' });
};

const ligne = (page: Page) => page.getByRole('button', { name: /^Hypothèses de marché/ });
const mot = (page: Page) => ligne(page).locator('[data-valeur-liste]');
const annonce = (zone: Locator) => zone.getByRole('status');
const ANNONCE = 'Valeurs personnalisées';
const boutonRetablir = (zone: Locator) => zone.getByRole('button', { name: 'Rétablir les valeurs du profil' });
const valeurCarte = (page: Page) => page.getByRole('region', { name: /^Meilleur scénario pour/ }).locator('[data-valeur]');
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
  await expect(feuille.getByRole('radio', { name: 'Prudent' })).not.toBeChecked();
  await expect.poll(() => classement(page).allInnerTexts()).not.toEqual(avant);
  await feuille.getByRole('radio', { name: 'Prudent' }).check();
  await expect(rendement).toHaveValue('6');
  await expect(ligne(page)).toContainText('Prudent');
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
    await onglet(page, 'Synthèse').click();
    await expect(valeurCarte(page)).toBeVisible();
    await expect(ligne(page)).toContainText('Prudent');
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
  const evenementMarche = feuille.getByRole('combobox', { name: 'Type' });
  await expect(evenementMarche).toHaveValue('aucun');
  await evenementMarche.selectOption('Krach');
  await expect(feuille.getByRole('combobox', { name: 'Année du krach' })).toHaveValue('2027');
  await expect(valeurCarte(page)).not.toHaveText(avant);
  await expect(mot(page)).toHaveText('Krach');
  const anneesKrach = await feuille.getByRole('combobox', { name: 'Année du krach' }).locator('option').allInnerTexts();
  expect(anneesKrach.at(-1)).toBe('2083');
  const krachDebut = await valeurCarte(page).innerText();
  await feuille.getByRole('combobox', { name: 'Année du krach' }).selectOption('2059');
  await expect(valeurCarte(page)).not.toHaveText(krachDebut);
  await evenementMarche.selectOption('Stagnation');
  await expect(feuille.getByRole('combobox', { name: 'Année du krach' })).toHaveCount(0);
  await expect(feuille.getByRole('combobox', { name: 'Durée de la stagnation' })).toHaveValue('10');
  await feuille.getByRole('combobox', { name: 'Durée de la stagnation' }).selectOption('30');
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
  await expect.poll(() => classement(page).allInnerTexts()).not.toEqual(criseDebut);
  await evenementMarche.selectOption('Aucun');
  await expect(valeurCarte(page)).toHaveText(avant);
  await expect(mot(page)).toHaveText('Prudent');
});

test('résume les hypothèses de marché en un mot sur une ligne et garde le détail dans la feuille @largeurs', async ({ page }) => {
  const feuille = await ouvrir(page);
  const rendement = feuille.getByRole('textbox', { name: 'Rendement de la bourse' });
  const evenementMarche = feuille.getByRole('combobox', { name: 'Type' });
  const verifier = async (attendu: string, coche: string | null) => {
    await page.keyboard.press('Escape');
    await expect(feuille).toBeHidden();
    await expect(mot(page)).toHaveText(attendu);
    for (const texte of [ligne(page).getByText('Hypothèses de marché', { exact: true }), mot(page)]) {
      expect(await texte.evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)))).toBe(1);
    }
    await ligne(page).click();
    if (coche) await expect(feuille.getByRole('radio', { name: coche })).toBeChecked();
    else await expect(feuille.getByRole('radio', { checked: true })).toHaveCount(0);
    await expect(annonce(feuille)).toHaveText(coche ? '' : ANNONCE);
  };
  for (const profil of ['Pessimiste', 'Prudent', 'Favorable']) {
    await feuille.getByRole('radio', { name: profil }).check();
    await verifier(profil, profil);
  }
  for (const [type, attendu] of [
    ['krach', 'Krach'],
    ['stagnation', 'Stagnation'],
    ['crise-japonaise', 'Crise'],
  ] as const) {
    await evenementMarche.selectOption({ value: type });
    await verifier(attendu, 'Favorable');
  }
  await rendement.fill('9');
  await verifier('Crise', null);
  await evenementMarche.selectOption({ value: 'aucun' });
  await verifier('Personnalisé', null);
  for (const refuse of ['', '40']) {
    await rendement.fill(refuse);
    await verifier('Personnalisé', null);
    await expect(rendement).toHaveAttribute('aria-invalid', 'true');
  }
});

for (const [geste, agir, focus] of [
  ['« Rétablir »', (f: Locator) => boutonRetablir(f).click(), (f: Locator) => f.getByRole('radio', { name: 'Prudent' })],
  ['la frappe', (f: Locator) => f.getByRole('textbox', { name: 'Inflation' }).fill('2'), (f: Locator) => f.getByRole('textbox', { name: 'Inflation' })],
  ['le choix d’un profil', (f: Locator) => f.getByRole('radio', { name: 'Prudent' }).check(), (f: Locator) => f.getByRole('radio', { name: 'Prudent' })],
] as const) {
  test(`garde la feuille ouverte quand ${geste} vide la saisie`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Quitter le parcours' }).click();
    await section(page, 'Marché').check();
    await page.getByRole('textbox', { name: 'Inflation' }).fill('3');
    await onglet(page, 'Synthèse').click();
    await ligne(page).click();
    await animationsFinies(page);
    const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
    await agir(feuille);
    await expect(feuille.getByRole('textbox', { name: 'Inflation' })).toHaveValue('2');
    await expect(feuille.getByRole('radio', { name: 'Prudent' })).toBeChecked();
    await expect(annonce(feuille)).toHaveText('');
    await expect(focus(feuille)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(feuille).toBeHidden();
    await expect(ligne(page)).toBeFocused();
    await onglet(page, 'Saisie').click();
    await onglet(page, 'Synthèse').click();
    await expect(page.getByRole('button', { name: 'Remplir ma saisie' })).toBeVisible();
  });
}

const imposes = (zone: Locator, periode: string) => zone.getByRole('region', { name: `Taux imposés ${periode}`, exact: true }).locator('dl > div');
const taux = (zone: Locator, nom: string) => zone.getByRole('textbox', { name: nom, exact: true });

const ECRANS = {
  Synthèse: ouvrir,
  Saisie: async (page: Page) => {
    await ouvrirOnglet(page, 'Saisie');
    await section(page, 'Marché').check();
    return page.getByRole('main');
  },
};

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: montre les taux imposés par chaque événement de marché et leurs années`, async ({ page }) => {
    const zone = await afficher(page);
    const titres = zone.getByRole('heading', { name: /^Taux imposés/ });
    const evenementMarche = zone.getByRole('combobox', { name: 'Type' });
    await expect(titres).toHaveCount(0);
    await expect(zone.getByText(/^Hors 2/)).toHaveCount(0);

    await evenementMarche.selectOption('Krach');
    await expect(titres).toHaveCount(0);
    await expect(taux(zone, 'Bourse')).toHaveValue('−45');
    await expect(taux(zone, 'Bourse')).toHaveAccessibleDescription('Proche de 2008\u202f: −45%');
    await expect(taux(zone, 'Immobilier')).toHaveValue('−10');
    await expect(taux(zone, 'Immobilier')).toHaveAccessibleDescription('Proche de 2008\u202f: −10%');
    await expect(taux(zone, 'Rendement de la bourse')).toHaveAccessibleDescription('Hors 2027');
    await expect(taux(zone, 'Hausse des loyers')).toHaveAccessibleDescription('');

    await evenementMarche.selectOption('Stagnation');
    await expect(imposes(zone, 'de 2027 à 2036')).toHaveText(['Rendement de la bourse0%/an', 'Hausse des prix immobiliers0%/an']);
    await expect(taux(zone, 'Hausse des prix immobiliers')).toHaveAccessibleDescription('Hors 2027 à 2036');

    await evenementMarche.selectOption('Crise à la japonaise');
    await expect(titres).toHaveCount(2);
    await expect(imposes(zone, 'de 2027 à 2029')).toHaveText(['Rendement de la bourse−24,2%/an', 'Hausse des prix immobiliers−3,5%/an', 'Hausse des loyers2,6%/an', 'Inflation2,7%/an', 'Taux du Livret A4,6%/an']);
    await expect(imposes(zone, 'de 2030 à 2036')).toHaveText(['Rendement de la bourse0%/an', 'Hausse des prix immobiliers−2,4%/an', 'Hausse des loyers1,2%/an', 'Inflation0,6%/an', 'Taux du Livret A1%/an']);
    await zone.getByRole('button', { name: 'Paramètres avancés' }).click();
    for (const nom of ['Rendement de la bourse', 'Hausse des prix immobiliers', 'Hausse des loyers', 'Inflation', 'Taux du Livret A']) {
      await expect(taux(zone, nom)).toHaveAccessibleDescription('Hors 2027 à 2036');
      await expect(taux(zone, nom)).toBeEditable();
    }
    await expect(taux(zone, 'Frais de revente')).toHaveAccessibleDescription('');
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });

    await taux(zone, 'Inflation').fill('3');
    await expect(imposes(zone, 'de 2027 à 2029').nth(3)).toHaveText('Inflation2,7%/an');
    await evenementMarche.selectOption('Aucun');
    await expect(titres).toHaveCount(0);
    await expect(zone.getByText(/^Hors 2/)).toHaveCount(0);
    await expect(taux(zone, 'Inflation')).toHaveValue('3');
  });
}

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: marque d’une pastille les seuls taux personnalisés @largeurs`, async ({ page }) => {
    const zone = await afficher(page);
    const pastilles = zone.locator('[data-personnalisee]');
    await zone.getByRole('combobox', { name: 'Type' }).selectOption('Krach');
    await zone.getByRole('radio', { name: 'Pessimiste' }).check();
    await expect(pastilles).toHaveCount(0);
    for (const [nom, valeur, defaut] of [['Rendement de la bourse', '5', '4'], ['Immobilier', '-25,5', '-10']] as const) {
      await taux(zone, nom).fill(valeur);
      await expect(pastilles).toHaveCount(1);
      await expect(taux(zone, nom)).toHaveAccessibleDescription(/Valeur personnalisée$/);
      expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
      await taux(zone, nom).fill(defaut);
      await expect(pastilles).toHaveCount(0);
    }
    await taux(zone, 'Rendement de la bourse').fill('');
    await expect(taux(zone, 'Rendement de la bourse')).toHaveAttribute('aria-invalid', 'true');
    await expect(pastilles).toHaveCount(0);
  });
}

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: modifie les taux du krach, les garde quand l’année change et les remet par défaut @largeurs`, async ({ page }) => {
    const zone = await afficher(page);
    const evenementMarche = zone.getByRole('combobox', { name: 'Type' });
    await evenementMarche.selectOption('Krach');
    const annee = zone.getByRole('combobox', { name: 'Année du krach' });
    await taux(zone, 'Bourse').fill('-60');
    await taux(zone, 'Immobilier').fill('-25,5');
    await taux(zone, 'Immobilier').blur();
    await annee.selectOption('2040');
    await expect(taux(zone, 'Bourse')).toHaveValue('−60');
    await expect(taux(zone, 'Immobilier')).toHaveValue('−25,5');
    await expect(taux(zone, 'Rendement de la bourse')).toHaveValue('6');

    for (const [texte, message] of [['60', 'Entre −90% et 0%'], ['-100', 'Entre −90% et 0%'], ['', 'À renseigner'], ['2x', 'Nombre attendu']] as const) {
      await taux(zone, 'Bourse').fill(texte);
      await expect(taux(zone, 'Bourse')).toHaveAttribute('aria-invalid', 'true');
      await expect(taux(zone, 'Bourse')).toHaveAccessibleDescription(message);
    }
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });

    await boutonRetablir(zone).click();
    await expect(evenementMarche).toHaveValue('aucun');
    await expect(taux(zone, 'Bourse')).toHaveCount(0);
    await evenementMarche.selectOption('Krach');
    await expect(taux(zone, 'Bourse')).toHaveValue('−45');
    await expect(taux(zone, 'Immobilier')).toHaveValue('−10');
  });
}

test('recalcule le classement avec les taux du krach et retire les résultats tant qu’un taux est vide', async ({ page }) => {
  const feuille = await ouvrir(page);
  await feuille.getByRole('combobox', { name: 'Type' }).selectOption('Krach');
  for (const [nom, valeur] of [['Bourse', '-80'], ['Immobilier', '-60']] as const) {
    const avant = await classement(page).allInnerTexts();
    await taux(feuille, nom).fill(valeur);
    await expect.poll(() => classement(page).allInnerTexts()).not.toEqual(avant);
  }
  await taux(feuille, 'Bourse').fill('');
  await expect(page.locator('[data-valeur]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Il manque\u202f: Bourse l’année du krach.')).toBeVisible();
});

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: annonce les hypothèses personnalisées et rétablit toutes les valeurs du profil choisi`, async ({ page }) => {
    const zone = await afficher(page);
    const retablir = boutonRetablir(zone);
    const profil = (nom: string) => zone.getByRole('radio', { name: nom, exact: true });
    const avances = zone.getByRole('button', { name: /^Paramètres avancés/ });
    await profil('Pessimiste').check();
    const pessimiste = await classement(page).allInnerTexts();
    await profil('Prudent').check();
    await expect(annonce(zone)).toHaveText('');
    await expect(retablir).toHaveCount(0);

    const rendement = taux(zone, 'Rendement de la bourse');
    const position = async () => (await rendement.boundingBox())!.y;
    await animationsFinies(page);
    const hauteur = await position();
    await rendement.fill('9');
    await expect(annonce(zone)).toHaveText(ANNONCE);
    await expect(retablir).toBeVisible();
    expect(await position()).toBe(hauteur);

    await avances.click();
    await taux(zone, 'Taux du Livret A').fill('3');
    await taux(zone, 'Vacance locative').fill('8');
    await expect(avances).toHaveText('Paramètres avancés, 2 modifiés');
    await zone.getByRole('combobox', { name: 'Type' }).selectOption('Krach');
    await profil('Pessimiste').check();
    await expect(profil('Pessimiste')).toBeChecked();
    await expect(rendement).toHaveValue('4');
    await expect(taux(zone, 'Taux du Livret A')).toHaveValue('3');
    await expect(taux(zone, 'Vacance locative')).toHaveValue('8');
    await expect(annonce(zone)).toHaveText(ANNONCE);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });

    await animationsFinies(page);
    expect(await contrastesInsuffisants(page, ecran === 'Synthèse' ? 'dialog[open]' : 'main')).toEqual([]);

    await retablir.click();
    await expect(retablir).toHaveCount(0);
    await expect(annonce(zone)).toHaveText('');
    await expect(profil('Pessimiste')).toBeChecked();
    await expect(profil('Pessimiste')).toBeFocused();
    await expect(avances).toHaveText('Paramètres avancés');
    await expect(rendement).toHaveValue('4');
    await expect(taux(zone, 'Taux du Livret A')).toHaveValue('1,7');
    await expect(taux(zone, 'Vacance locative')).toHaveValue('5');
    await expect(zone.getByRole('combobox', { name: 'Type' })).toHaveValue('aucun');
    if (ecran === 'Synthèse') {
      await expect(ligne(page)).toContainText('Pessimiste');
      await expect.poll(() => classement(page).allInnerTexts()).toEqual(pessimiste);
    }
  });
}

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: propose de rétablir après une modification ou un événement, jamais pour un profil seulement choisi`, async ({ page }) => {
    const zone = await afficher(page);
    const retablir = zone.getByRole('button', { name: /^Rétablir/ });
    const evenement = zone.getByRole('combobox', { name: 'Type' });
    const inflation = taux(zone, 'Inflation');
    await zone.getByRole('button', { name: /^Paramètres avancés/ }).click();
    const vacance = taux(zone, 'Vacance locative');
    for (const [profil, valeur] of [['Pessimiste', '2,5'], ['Favorable', '1,5'], ['Prudent', '2']] as const) {
      await zone.getByRole('radio', { name: profil }).check();
      await expect(inflation).toHaveValue(valeur);
      await expect(retablir).toHaveCount(0);
      for (const [champ, autre, initiale] of [[inflation, '3', valeur], [vacance, '8', '5']] as const) {
        await champ.fill(autre);
        await expect(retablir).toHaveCount(1);
        await champ.fill(initiale);
        await expect(retablir).toHaveCount(0);
      }
      await evenement.selectOption('Stagnation');
      await expect(retablir).toHaveCount(1);
      await evenement.selectOption('Aucun');
      await expect(retablir).toHaveCount(0);
    }
  });
}

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: ne répète ni le profil ni l’événement, et place « Rétablir » sur la ligne du titre sans déplacer les champs, dès 320px @largeurs`, async ({ page }) => {
    const zone = await afficher(page);
    const titre = zone.getByRole('heading', { level: 2, name: 'Hypothèses de marché', exact: true });
    const champ = taux(zone, 'Rendement de la bourse');
    const tauxSaisis = zone.getByRole('heading', { level: 3, name: 'Taux saisis' });
    const evenement = zone.getByRole('combobox', { name: 'Type' });
    const retablir = boutonRetablir(zone);
    const milieu = async (l: Locator) => {
      const { y, height } = (await l.boundingBox())!;
      return y + height / 2;
    };
    for (const largeur of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width: largeur, height: 844 });
      await animationsFinies(page);
      await expect(retablir).toHaveCount(0);
      const place = async () => ({ titre: await titre.boundingBox(), taux: await tauxSaisis.boundingBox() });
      const placeDuChamp = await champ.boundingBox();
      const avant = await place();
      const verifier = async () => {
        await expect(retablir).toBeVisible();
        expect(Math.abs((await milieu(retablir)) - (await milieu(titre)))).toBeLessThanOrEqual(2);
        expect(await place()).toEqual(avant);
        expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
      };
      await champ.pressSequentially(',5');
      await expect(champ).toBeFocused();
      await verifier();
      expect(await champ.boundingBox()).toEqual(placeDuChamp);
      await champ.fill('6');
      await expect(retablir).toHaveCount(0);
      expect(await place()).toEqual(avant);
      expect(await champ.boundingBox()).toEqual(placeDuChamp);
      for (const type of ['Krach', 'Stagnation', 'Crise à la japonaise']) {
        await evenement.selectOption(type);
        for (const valeur of ['9', '6']) {
          await champ.fill(valeur);
          await verifier();
          await expect(zone.getByRole('heading', { name: /Pessimiste|Prudent|Favorable|Personnalisé|krach en|stagnation de|crise à la japonaise de/ })).toHaveCount(0);
        }
      }
      await evenement.selectOption('Aucun');
      await expect(retablir).toHaveCount(0);
    }
  });
}

for (const [ecran, afficher] of Object.entries(ECRANS)) {
  test(`${ecran}\u202f: revient au profil choisi même quand les taux saisis sont ceux d’un autre profil`, async ({ page }) => {
    const zone = await afficher(page);
    const profil = (nom: string) => zone.getByRole('radio', { name: nom, exact: true });
    await profil('Pessimiste').check();
    for (const [nom, valeur] of [['Rendement de la bourse', '6'], ['Hausse des prix immobiliers', '2'], ['Hausse des loyers', '2'], ['Inflation', '2']] as const) {
      await taux(zone, nom).fill(valeur);
      await expect(annonce(zone)).toHaveText(ANNONCE);
      for (const autre of ['Pessimiste', 'Prudent', 'Favorable']) await expect(profil(autre)).not.toBeChecked();
      await expect(zone.locator('[data-personnalisee]').first()).toBeVisible();
    }
    await expect(profil('Prudent')).not.toBeChecked();
    await taux(zone, 'Inflation').fill('2,1');
    await boutonRetablir(zone).click();
    await expect(profil('Pessimiste')).toBeChecked();
    await expect(taux(zone, 'Rendement de la bourse')).toHaveValue('4');
    await expect(taux(zone, 'Inflation')).toHaveValue('2,5');

    for (const [nom, valeur] of [['Rendement de la bourse', '6'], ['Hausse des prix immobiliers', '2'], ['Hausse des loyers', '2'], ['Inflation', '2']] as const) await taux(zone, nom).fill(valeur);
    await profil('Prudent').check();
    await expect(profil('Prudent')).toBeChecked();
    await expect(annonce(zone)).toHaveText('');
    await expect(zone.getByRole('button', { name: /^Rétablir/ })).toHaveCount(0);
  });
}

test('bloque les taux remplacés pendant toute la période simulée et garde leur valeur', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await page.getByRole('textbox', { name: 'Âge moyen' }).fill('59');
  await page.getByRole('button', { name: 'Paramètres avancés' }).click();
  await page.getByRole('textbox', { name: 'Durée de la retraite' }).fill('25');
  await section(page, 'Marché').check();
  const saisie = page.getByRole('main');
  await taux(saisie, 'Rendement de la bourse').fill('40');
  await saisie.getByRole('combobox', { name: 'Type' }).selectOption('Stagnation');
  await saisie.getByRole('combobox', { name: 'Durée de la stagnation' }).selectOption('30');
  const verifier = async (zone: Locator) => {
    for (const [nom, valeur] of [['Rendement de la bourse', '40'], ['Hausse des prix immobiliers', '2']] as const) {
      await expect(taux(zone, nom)).toBeDisabled();
      await expect(taux(zone, nom)).toHaveValue(valeur);
      await expect(taux(zone, nom)).toHaveAccessibleDescription('Taux remplacé pendant toute la période simulée');
    }
    await expect(taux(zone, 'Hausse des loyers')).toBeEditable();
  };
  await verifier(saisie);
  await onglet(page, 'Synthèse').click();
  await expect(valeurCarte(page)).toBeVisible();
  await ligne(page).click();
  const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
  await verifier(feuille);
  await feuille.getByRole('combobox', { name: 'Type' }).selectOption('Aucun');
  await expect(taux(feuille, 'Rendement de la bourse')).toBeEditable();
  await expect(taux(feuille, 'Rendement de la bourse')).toHaveValue('40');
  await expect(taux(feuille, 'Rendement de la bourse')).toHaveAccessibleDescription('Entre −10% et 20%');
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

test('retire le mobilier quand aucun bien ne peut être meublé et le rend avec sa valeur par défaut s’il était refusé', async ({ page }) => {
  const feuille = await ouvrir(page);
  const mobilier = page.getByRole('textbox', { name: 'Mobilier d’un meublé' });
  await feuille.getByRole('button', { name: /^Paramètres avancés/ }).click();
  await mobilier.fill('60000');
  await expect(feuille.getByText('Entre 0€ et 50\u202f000€')).toBeVisible();
  await expect(valeurCarte(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await onglet(page, 'Saisie').click();
  await section(page, 'Locatifs').check();
  await page.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('reel-foncier');
  await section(page, 'Marché').check();
  await page.getByRole('main').getByRole('button', { name: /^Paramètres avancés/ }).click();
  await expect(page.getByRole('main').getByRole('textbox', { name: 'Vacance locative' })).toBeVisible();
  await expect(mobilier).toHaveCount(0);
  await onglet(page, 'Synthèse').click();
  await expect(valeurCarte(page)).toBeVisible();
  await expect(ligne(page)).toContainText('Prudent');
  await ligne(page).click();
  await expect(boutonRetablir(feuille)).toHaveCount(0);
  await feuille.getByRole('button', { name: /^Paramètres avancés/ }).click();
  await expect(feuille.getByRole('textbox', { name: 'Vacance locative' })).toBeVisible();
  await expect(mobilier).toHaveCount(0);
  await page.keyboard.press('Escape');
  await onglet(page, 'Saisie').click();
  await section(page, 'Locatifs').check();
  await page.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('lmnp-reel');
  await section(page, 'Marché').check();
  await page.getByRole('main').getByRole('button', { name: /^Paramètres avancés/ }).click();
  await expect(mobilier).toHaveValue('5\u202f000');
});
