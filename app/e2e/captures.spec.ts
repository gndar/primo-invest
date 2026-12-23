import { expect, test } from './fixtures';
import { animationsFinies, positionDeLAnnee } from './outils';
import { avancer, choixDuGroupe, commencer, DEFINITIF, GROS_MONTANTS, imposerStagnation, onglet, ouvrirOnglet, PARCOURS_SEUL, permettreDeuxPrets, PLUS_VALUE, prevoirPlusGrand, remplirParcours, remplirSaisie, repondreAuxEcrans, RETOUR, saisir, section } from './remplir';

test.skip(process.env.PRIMO_CAPTURES !== '1', 'captures comparées seulement dans le conteneur Linux (ADR 0012)');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const feuille = new CSSStyleSheet();
    feuille.replaceSync('footer { visibility: hidden; }');
    document.adoptedStyleSheets = [feuille];
  });
});

for (const tab of ['Synthèse', 'Retraite', 'Saisie']) {
  test(`capture de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    if (tab === 'Saisie') await section(page, 'Ménage').check();
    await expect(tab === 'Saisie' ? page.getByRole('region', { name: 'Ménage' }) : page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}.png`, { fullPage: true });
  });
}

test('capture de la page de bienvenue @largeurs', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenue');
  await expect(page).toHaveScreenshot('Bienvenue.png');
});

for (const [nom, precedents, reponses] of [
  ['revenus', [['Deux personnes', '32']], ['3000', '2800']],
  ['logement', PARCOURS_SEUL.slice(0, 5), ['Lyon', '60']],
  ['projets', PARCOURS_SEUL.slice(0, 6), ['Pour vivre ailleurs', 'Pour un logement plus grand']],
  ['âge au départ', [...PARCOURS_SEUL.slice(0, 6), ['Pour vivre ailleurs']], []],
  ['logement après le départ', [...PARCOURS_SEUL.slice(0, 6), ['Pour vivre ailleurs'], ['50']], ['Nice', '80']],
  ['logement plus grand', [...PARCOURS_SEUL.slice(0, 6), ['Pour un logement plus grand'], ['50']], ['80']],
  ['locatif', PARCOURS_SEUL.slice(0, 7), []],
  ['bien locatif', [...PARCOURS_SEUL.slice(0, 7), ['Oui']], ['Lyon', '30']],
] as const) {
  test(`capture de l’écran ${nom} du parcours guidé @largeurs`, async ({ page }) => {
    await commencer(page);
    await repondreAuxEcrans(page, precedents);
    await saisir(page, reponses);
    await page.evaluate(() => document.fonts.ready);
    if (reponses.length > 0) await expect(avancer(page)).toBeEnabled();
    await expect(page).toHaveScreenshot(`Parcours ${nom}.png`, { fullPage: true });
  });
}

test('capture de l’accord avant de supprimer un bien locatif @largeurs', async ({ page }) => {
  await commencer(page);
  await repondreAuxEcrans(page, [...PARCOURS_SEUL.slice(0, 7), ['Oui'], ['Lyon', '30']]);
  for (let i = 0; i < 2; i += 1) await page.getByRole('button', { name: 'Écran précédent' }).click();
  await saisir(page, ['Non']);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Supprimer votre bien locatif\u202f?');
  await expect(page).toHaveScreenshot('Parcours suppression.png', { fullPage: true });
});

test('capture de l’onglet Scénarios @largeurs', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Scénarios').click();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Scénarios');
  await expect(page).toHaveScreenshot('Scénarios.png', { fullPage: true });
  await page.locator('details summary').first().click();
  await expect(page).toHaveScreenshot('Scénarios groupe ouvert.png', { fullPage: true });
});

for (const [nom, titre] of [['Logement', 'Logement à acquérir'], ['Locatifs', 'Studio']] as const) {
  test(`capture de la section ${nom} de la Saisie @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, 'Saisie');
    await section(page, nom).check();
    await expect(page.getByRole('region', { name: titre })).toBeVisible();
    await expect(page).toHaveScreenshot(`Saisie ${nom}.png`, { fullPage: true });
  });
}

for (const tab of ['Synthèse', 'Retraite']) {
  test(`capture des scénarios non proposés de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await remplirParcours(page);
    await onglet(page, tab).click();
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}-non-proposés.png`, { fullPage: true });
  });

  test(`capture des hypothèses non valides de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await remplirParcours(page);
    await onglet(page, 'Saisie').click();
    await page.getByRole('region', { name: 'Ménage' }).getByRole('textbox', { name: 'Budget logement et épargne' }).fill('300');
    await onglet(page, tab).click();
    await page.evaluate(() => document.fonts.ready);
    const nonValides = page.getByRole('region', { name: 'Hypothèses non valides', exact: true });
    await expect(nonValides).toBeVisible();
    await expect(nonValides).toHaveScreenshot(`${tab}-hypothèses-non-valides.png`);
  });

  test(`capture du détail d’un scénario de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    await page.getByRole('button', { name: 'Détail\u202f: Acheter et y vivre' }).click();
    const feuille = page.getByRole('dialog');
    await expect(feuille.getByRole('heading', { level: 3 }).first()).toBeVisible();
    if (tab === 'Synthèse') await expect(feuille.locator('svg.recharts-surface')).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}-détail.png`);
  });
}

for (const tab of ['Synthèse', 'Retraite']) {
  test(`capture du groupe avec retour à la retraite de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    await choixDuGroupe(page).selectOption(RETOUR);
    await animationsFinies(page);
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}-départ-et-retour.png`, { fullPage: true });
  });
}

test('capture du détail d’un départ avec retour à la retraite @largeurs', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await choixDuGroupe(page).selectOption(RETOUR);
  await page.getByRole('button', { name: 'Détail\u202f: Acheter, louer mon logement, puis y revenir' }).click();
  await expect(page.getByRole('dialog').locator('svg.recharts-surface')).toBeVisible();
  await animationsFinies(page);
  await expect(page).toHaveScreenshot('Synthèse-détail-départ-et-retour.png');
});

for (const tab of ['Synthèse', 'Retraite']) {
  test(`capture du groupe sans retour de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    await choixDuGroupe(page).selectOption(DEFINITIF);
    await animationsFinies(page);
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}-départ-définitif.png`, { fullPage: true });
  });
}

for (const tab of ['Synthèse', 'Retraite']) {
  test(`capture du groupe « Plus-value » de l’onglet ${tab} @largeurs`, async ({ page }) => {
    await remplirSaisie(page);
    await permettreDeuxPrets(page);
    await prevoirPlusGrand(page);
    await onglet(page, tab).click();
    await choixDuGroupe(page).selectOption(PLUS_VALUE);
    await animationsFinies(page);
    await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}-plus-value.png`, { fullPage: true });
  });
}

test('capture de la revente et de l’apport suivant dans le détail @largeurs', async ({ page }) => {
  await remplirSaisie(page);
  await prevoirPlusGrand(page);
  await onglet(page, 'Synthèse').click();
  await choixDuGroupe(page).selectOption(PLUS_VALUE);
  await page.getByRole('button', { name: 'Détail\u202f: Acheter, revendre, racheter plus grand' }).click();
  const feuille = page.getByRole('dialog');
  await animationsFinies(page);
  for (const [nom, titre] of [['revente', /^Revente en 2040/], ['apport', /^Achat en 2040/]] as const) await expect(feuille.getByRole('region', { name: titre })).toHaveScreenshot(`Synthèse-détail-${nom}.png`);
});

test('capture d’un chiffre signalé dans la Saisie @largeurs', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  const menage = page.getByRole('region', { name: 'Ménage' });
  await menage.getByRole('textbox', { name: 'Budget logement et épargne' }).fill('300');
  await page.evaluate(() => document.fonts.ready);
  const pastille = menage.getByRole('button', { name: /^Hypothèse non valide/ });
  await expect(pastille).toBeVisible();
  await expect(menage).toHaveScreenshot('Saisie-chiffre-signalé.png');
  await pastille.click();
  await expect(menage).toHaveScreenshot('Saisie-raison-affichée.png');
});

test('capture de la feuille Hypothèses de marché personnalisée @largeurs', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
  await feuille.getByRole('textbox', { name: 'Rendement de la bourse' }).fill('9');
  await feuille.getByRole('combobox', { name: 'Type' }).selectOption('Krach');
  await expect(feuille.getByRole('button', { name: 'Rétablir les valeurs du profil' })).toBeVisible();
  await expect(page).toHaveScreenshot('Hypothèses-personnalisées.png');
});

test('capture de la feuille Hypothèses de marché avec un autre profil seulement choisi @largeurs', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  const feuille = page.getByRole('dialog', { name: 'Hypothèses de marché' });
  await animationsFinies(page);
  await feuille.getByRole('radio', { name: 'Pessimiste' }).check();
  await expect(feuille.getByRole('radio', { name: 'Pessimiste' })).toBeChecked();
  await expect(page).toHaveScreenshot('Hypothèses-Pessimiste.png');
});

test('capture des événements sur le graphique de la Synthèse @largeurs', async ({ page }) => {
  await ouvrirOnglet(page, 'Synthèse');
  await choixDuGroupe(page).selectOption(RETOUR);
  await imposerStagnation(page, 2040, 10);
  const achat = page.getByRole('list', { name: 'Scénarios' }).locator('li[data-id="Acheter, louer mon logement, puis y revenir"]').getByRole('button').first();
  if ((await achat.getAttribute('aria-pressed')) === 'false') await achat.click();
  await animationsFinies(page);
  const graphique = page.getByRole('region', { name: /^Patrimoine net liquidable en/ });
  await expect(graphique.locator('.recharts-line')).toHaveCount(3);
  await expect(graphique).toHaveScreenshot('Synthèse-événements.png');
  const { x, y } = await positionDeLAnnee(graphique.locator('figure'), 2035, { debut: 2027, fin: 2083 });
  await page.mouse.move(x, y);
  await expect(graphique.getByRole('status')).toHaveText(/Déménagement\s*$/);
  await expect(graphique).toHaveScreenshot('Synthèse-événements-lus.png');
});

test('capture des trois graphiques avec de gros montants @largeurs', async ({ page }) => {
  await remplirParcours(page, GROS_MONTANTS);
  for (const [nom, titre] of [['Synthèse', /^Patrimoine net liquidable en/], ['Retraite', /^Capital restant en/]] as const) {
    await onglet(page, nom).click();
    await page.evaluate(() => document.fonts.ready);
    const graphique = page.getByRole('region', { name: titre });
    await expect(graphique.locator('svg.recharts-surface')).toBeVisible();
    await animationsFinies(page);
    await expect(graphique).toHaveScreenshot(`${nom}-gros-montants.png`);
  }
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Détail\u202f: Acheter et y vivre' }).click();
  const detail = page.getByRole('dialog');
  await expect(detail.locator('svg.recharts-surface')).toBeVisible();
  await animationsFinies(page);
  await expect(page).toHaveScreenshot('Synthèse-détail-gros-montants.png');
});
