import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies, bords, contrastesInsuffisants, debordement, ecart, textesSous12px } from './outils';
import { choixDuGroupe, avancer, commencer, estAuRang, onglet, PARCOURS_SEUL, remplirParcours, remplirSaisie, repondre, repondreAuxEcrans, saisir, section } from './remplir';

const continuer = (page: Page) => page.getByRole('button', { name: 'Continuer' });
const quitter = (page: Page) => page.getByRole('main').getByRole('button', { name: 'Quitter le parcours', exact: true });
const reprendre = (page: Page) => page.getByRole('main').getByRole('button', { name: 'Reprendre le parcours guidé', exact: true });
const stockage = (page: Page) => page.evaluate(() => JSON.stringify(localStorage));
const titre = (page: Page) => page.getByRole('heading', { level: 1 });
const champ = (page: Page) => page.getByRole('main').getByRole('textbox');
const question = (page: Page, nom: string | RegExp) => page.getByRole('heading', { level: 2, name: nom });
const region = (page: Page, nom: string) => page.getByRole('region', { name: nom });
const ouvrirSaisie = async (page: Page, nom: string) => {
  await onglet(page, 'Saisie').click();
  await section(page, nom).check();
};

const reprendreDepuis = async (page: Page) => {
  await onglet(page, 'Saisie').click();
  await reprendre(page).click();
};
const raisons = (page: Page) => region(page, 'Scénarios non proposés').getByRole('listitem');

const ORIGINES = /sources?\b|origine|observatoire|DGFiP|ANIL|SDES|médiane|moyenne d|convention|\b20(1\d|2[0-6])\b/i;

const couleur = (champ: Locator) => champ.evaluate((e) => getComputedStyle(e).color);

test('guide le premier lancement jusqu’à la synthèse, étape par étape', async ({ page }) => {
  await commencer(page);
  await expect(titre(page)).toHaveText('Vous, écran 1 sur 9');
  await expect(question(page, /^Combien êtes-vous à acheter/)).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navigation principale' })).toHaveCount(0);
  await repondre(page, 1, ['Une personne', '41']);
  await expect(page.getByText('2/9')).toBeVisible();
  await expect(champ(page)).toHaveValue('');
  await expect(continuer(page)).toBeDisabled();
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  await expect(page.getByRole('button', { name: 'Une personne' })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => localStorage.clear());
  await remplirParcours(page);
  await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ })).toBeVisible();
});

test('accueille au premier lancement, puis pose la première question @largeurs', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading')).toHaveText(['Bienvenue']);
  await expect(page.getByRole('main').getByRole('paragraph')).toHaveText(['Primo Invest vous aide à faire les meilleurs choix pour vos premiers investissements immobiliers.', 'Vos données restent sur votre appareil.']);
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page.getByRole('navigation')).toHaveCount(0);
  const bouton = page.getByRole('button', { name: 'Commencer', exact: true });
  for (const largeur of [320, page.viewportSize()!.width]) {
    await page.setViewportSize({ width: largeur, height: 844 });
    await expect(quitter(page)).toHaveCount(1);
    await expect(quitter(page)).toBeInViewport({ ratio: 1 });
    await expect(bouton).toBeInViewport({ ratio: 1 });
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
    expect(await textesSous12px(page)).toBe(0);
    expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
  }
  await page.keyboard.press('Tab');
  await expect(quitter(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(bouton).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(question(page, /^Combien êtes-vous à acheter/)).toBeVisible();
  await expect(page.getByText('1/9')).toBeVisible();
});

test('quitte la page de bienvenue vers la Saisie et la retrouve tant que la saisie est vide', async ({ page }) => {
  await page.goto('/');
  await quitter(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saisie');
  await reprendre(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenue');
});

test('n’accueille plus dès qu’une réponse existe, et de nouveau après l’avoir effacée', async ({ page }) => {
  const age = region(page, 'Ménage').getByRole('textbox', { name: /^Âge/ });
  await page.goto('/');
  await quitter(page).click();
  await age.fill('41');
  await reprendre(page).click();
  await expect(page.getByText('1/9')).toBeVisible();
  await quitter(page).click();
  await age.fill('');
  await reprendre(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenue');
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bienvenue');
});

test('montre prix et loyer déduits de la surface sans leur source', async ({ page }) => {
  await commencer(page);
  await repondreAuxEcrans(page, [['Une personne', '40'], ['4000'], ['30%'], ['50000', '10000'], ['2000']]);
  await saisir(page, ['Lyon']);
  await expect(page.getByRole('definition')).toHaveCount(0);
  await saisir(page, ['50']);
  await expect(page.getByRole('definition')).toHaveText(['223\u202f000€', '760€/mois', '760€/an']);
  await expect(page.getByRole('term')).toHaveText(['Prix d’achat, valeur proposée', 'Loyer du même logement, valeur proposée', 'Taxe foncière, valeur proposée']);
  await expect(page.getByRole('main')).not.toContainText(ORIGINES);
});

test('refuse dans le parcours un budget supérieur aux revenus', async ({ page }) => {
  await commencer(page);
  await repondreAuxEcrans(page, [['Une personne', '32'], ['3000'], ['11%'], ['20000', '5000']]);
  await champ(page).fill('3001');
  await expect(page.getByRole('alert')).toHaveText('Au plus vos revenus, 3\u202f000€ par mois');
  await expect(continuer(page)).toBeDisabled();
  await champ(page).fill('3000');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(continuer(page)).toBeEnabled();
});

test('regroupe deux questions sur un écran et n’avance que par Continuer', async ({ page }) => {
  await commencer(page);
  await saisir(page, ['Une personne']);
  await estAuRang(page, 1);
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['17']);
  await expect(page.getByRole('alert')).toHaveText('Entre 18\u202fans et 69\u202fans');
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['41', 'Deux personnes']);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(question(page, 'Quel âge avez-vous en moyenne\u202f?')).toBeVisible();
  await expect(champ(page)).toHaveValue('41');
  await continuer(page).click();
  await expect(champ(page)).toHaveCount(2);
  await saisir(page, ['3000']);
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['3000', '2800']);
  await continuer(page).click();
  await saisir(page, ['30%']);
  await expect(titre(page)).toHaveText('Budget, écran 4 sur 9');
});

test('affiche une erreur sous sa question, reliée à son champ avec l’aide', async ({ page }) => {
  await commencer(page);
  await repondreAuxEcrans(page, [['Une personne', '41'], ['3000'], ['30%']]);
  await saisir(page, ['10000', '12000']);
  const [epargne, precaution] = [champ(page).nth(0), champ(page).nth(1)];
  const alerte = page.getByRole('alert');
  await expect(alerte).toHaveText('Au plus votre épargne, 10\u202f000€');
  await expect(precaution).toHaveAttribute('aria-invalid', 'true');
  await expect(precaution).toHaveAccessibleDescription(/3 à 6 mois.*Au plus votre épargne/);
  await expect(epargne).toHaveAttribute('aria-invalid', 'false');
  await expect(epargne).toHaveAccessibleDescription(/^Tous vos livrets/);
  const [[message], champs] = [await bords(alerte), await bords(champ(page))];
  expect(message!.top).toBeGreaterThanOrEqual(champs[1]!.bottom);
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['12000']);
  await expect(alerte).toHaveCount(0);
  await expect(continuer(page)).toBeEnabled();
});

test('se remplit au clavier et annonce l’étape au lecteur d’écran', async ({ page }) => {
  await commencer(page);
  await expect(titre(page)).toBeFocused();
  await expect(page.getByRole('form', { name: 'Vous, écran 1 sur 9' })).toBeVisible();
  await expect(page.getByRole('group', { name: /^Combien êtes-vous/ })).toBeVisible();
  for (const touche of ['Tab', 'Tab', 'Space', 'Tab', 'Tab']) await page.keyboard.press(touche);
  await expect(champ(page)).toBeFocused();
  await page.keyboard.type('41');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('form', { name: 'Vous, écran 2 sur 9' })).toBeVisible();
  await expect(champ(page)).toBeFocused();
  await expect(champ(page)).toHaveAccessibleName('Combien gagnez-vous par mois, net avant impôt\u202f?');
});

test('revient en arrière et reste sur sa question quand la liste d’écrans change', async ({ page }) => {
  await commencer(page);
  await repondreAuxEcrans(page, [['Une personne', '60'], ['4000'], ['30%'], ['200000', '10000'], ['2000'], ['Lyon', '50'], ['Non'], ['Non'], ['1500']]);
  await champ(page).pressSequentially('64');
  await expect(question(page, /^À quel âge partirez-vous à la retraite/)).toBeVisible();
  await expect(champ(page)).toHaveValue('64');
  await expect(page.getByText('10/11')).toBeVisible();
  await continuer(page).click();
  await expect(question(page, /^Où placez-vous/)).toBeVisible();
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  await expect(champ(page)).toHaveValue('64');
  await champ(page).fill('66');
  await expect(page.getByText('10/10')).toBeVisible();
  const precedent = page.getByRole('button', { name: 'Écran précédent' });
  while ((await precedent.count()) > 0) await precedent.click();
  await saisir(page, ['40']);
  await expect(page.getByText('1/9')).toBeVisible();
  for (let rang = 1; rang < 9; rang += 1) {
    await estAuRang(page, rang);
    await continuer(page).click();
  }
  await expect(champ(page)).toHaveValue('1\u202f500');
  await expect(avancer(page)).toHaveText('Voir la synthèse');
});

test('garde les écrans lisibles et Continuer atteignable à 320px, clavier ouvert @largeurs', async ({ page }) => {
  await commencer(page);
  for (const [i, r] of [['Deux personnes', '32'], ['3000', '2800'], ['30%'], ['60000', '15000'], ['2400'], ['Moyenne nationale', '60'], ['Pour vivre ailleurs', 'Pour un logement plus grand'], ['50'], ['Nice', '80'], ['55'], ['90'], ['Oui'], ['Lyon', '30'], ['2800']].entries()) {
    await estAuRang(page, i + 1);
    for (const [width, height] of [[320, 568], [page.viewportSize()!.width, 844]] as const) {
      await page.setViewportSize({ width, height });
      expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
      expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
      expect(await textesSous12px(page)).toBe(0);
    }
    if (r.length > 1 && (await champ(page).count()) > 0) {
      const normale = page.viewportSize()!;
      await page.setViewportSize({ width: 320, height: 300 });
      await saisir(page, r);
      const dernier = champ(page).last();
      await quitter(page).focus();
      while (!(await dernier.evaluate((e) => e === document.activeElement))) await page.keyboard.press('Tab');
      await expect(avancer(page)).toBeInViewport({ ratio: 1 });
      const [[saisi], [bouton]] = [await bords(dernier), await bords(avancer(page))];
      expect(saisi!.top).toBeGreaterThanOrEqual(0);
      expect(saisi!.bottom).toBeLessThanOrEqual(bouton!.top);
      await avancer(page).click();
      await page.setViewportSize(normale);
    } else await repondre(page, i + 1, r);
  }
  await expect(titre(page)).toHaveText('Synthèse');
});

test('ne masque rien derrière Continuer sur un écran de 320 sur 568px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await commencer(page);
  const masques = () =>
    page.getByRole('form').evaluate((form) => {
      const bouton = form.querySelector('[type="submit"]')!.getBoundingClientRect();
      return [...form.querySelectorAll('h2, li, input, select, button:not([type="submit"]), [role="alert"], dt, dd')].filter((e) => e.getBoundingClientRect().bottom > bouton.top + 0.5).map((e) => e.textContent);
    });
  for (const [i, r] of [['Deux personnes', '32'], ['3000', '2800'], ['30%'], ['60000', '15000'], ['2400'], ['Moyenne nationale', '60'], ['Pour vivre ailleurs', 'Pour un logement plus grand'], ['50'], ['Moyenne nationale', '80'], ['55'], ['90'], ['Oui'], ['Paris', '300'], ['900'], ['2800']].entries()) {
    await estAuRang(page, i + 1);
    if (r.length > 1 || /^\d+$/.test(r[0]!)) {
      await saisir(page, r);
      await page.evaluate(() => window.scrollTo(0, 0));
      expect.soft(await masques(), `écran ${i + 1}`).toEqual([]);
      await avancer(page).click();
    } else await repondre(page, i + 1, r);
  }
});

test('quitte le parcours ouvert sur le deuxième revenu et retrouve les résultats à une personne', async ({ page }) => {
  await remplirParcours(page, PARCOURS_SEUL);
  await ouvrirSaisie(page, 'Ménage');
  const personnes = region(page, 'Ménage').getByRole('combobox', { name: 'Acheteurs' });
  await personnes.selectOption('Deux personnes');
  await onglet(page, 'Synthèse').click();
  await expect(page.getByText('Il manque\u202f: Second revenu avant impôt.')).toBeVisible();
  await expect(page.locator('[data-valeur]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
  await expect(page.getByText('2/9')).toBeVisible();
  await expect(champ(page)).toHaveCount(2);
  await expect(champ(page).nth(1)).toHaveValue('');
  await expect(continuer(page)).toBeDisabled();
  await quitter(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saisie');
  await personnes.selectOption('Une personne');
  await onglet(page, 'Synthèse').click();
  await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ })).toBeVisible();
});

test('propose une seule sortie à chaque écran du parcours @largeurs', async ({ page }) => {
  await commencer(page);
  for (const [i, r] of PARCOURS_SEUL.entries()) {
    await expect(page.getByText(`${i + 1}/9`)).toBeVisible();
    await expect(quitter(page)).toHaveCount(1);
    await expect(quitter(page)).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Écran précédent' })).toHaveCount(i === 0 ? 0 : 1);
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
    await repondre(page, i + 1, r);
  }
});

for (const [etat, valeur, conservee] of [['vide', '', ''], ['refusée', '5', '5']] as const) {
  test(`quitte au clavier avec une réponse ${etat}, garde les réponses et reprend à cet écran`, async ({ page }) => {
    await commencer(page);
    await repondre(page, 1, ['Une personne', '41']);
    await page.getByRole('button', { name: 'Écran précédent' }).click();
    await champ(page).fill(valeur);
    await expect(continuer(page)).toBeDisabled();
    await quitter(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saisie');
    const menage = region(page, 'Ménage');
    await expect(menage.getByRole('combobox', { name: 'Acheteurs' })).toHaveValue('1');
    await expect(menage.getByRole('textbox', { name: 'Âge', exact: true })).toHaveValue(conservee);
    await onglet(page, 'Synthèse').click();
    await expect(page.locator('[data-valeur]')).toHaveCount(0);
    await expect(page.getByText(/^Il manque\u202f: .*Revenu/)).toBeVisible();
    await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
    await expect(page.getByText('1/9')).toBeVisible();
  });
}


test('termine chaque section de la Saisie par la reprise du parcours, visible en entier dès 320px @largeurs', async ({ page }) => {
  await remplirSaisie(page);
  for (const largeur of [320, page.viewportSize()!.width]) {
    await page.setViewportSize({ width: largeur, height: 844 });
    for (const nom of ['Ménage', 'Logement', 'Locatifs', 'Marché']) {
      await section(page, nom).check();
      await animationsFinies(page);
      await expect(reprendre(page)).toHaveCount(1);
      await expect(page.locator('main > *').last()).toHaveText('Reprendre le parcours guidé');
      const [bouton] = await bords(reprendre(page));
      expect(bouton!.bottom - bouton!.top).toBeGreaterThanOrEqual(44);
      expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
      expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
    }
  }
});

test('nomme les quatre sections de la Saisie sur une ligne dès 320px @largeurs', async ({ page }) => {
  await remplirSaisie(page);
  const segments = page.getByRole('group', { name: 'Section' }).locator('label');
  for (const largeur of [320, page.viewportSize()!.width]) {
    await page.setViewportSize({ width: largeur, height: 844 });
    await expect(segments).toHaveText(['Ménage', 'Logement', 'Locatifs', 'Marché']);
    const places = await bords(segments);
    expect(ecart(places.map((b) => b.top))).toBe(0);
    expect(await segments.evaluateAll((l) => l.filter((x) => x.scrollWidth > x.clientWidth).length)).toBe(0);
    const textes = await bords(segments.locator('[data-text]'));
    for (const [i, t] of textes.entries()) expect(t.left >= places[i]!.left && t.right <= places[i]!.right).toBe(true);
  }
});

test('interroge dans le parcours sur le logement à acquérir', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Logement');
  const acquisition = region(page, 'Logement à acquérir');
  await acquisition.getByRole('textbox', { name: 'Surface' }).fill('');
  await reprendre(page).click();
  await expect(titre(page)).toHaveText(/^Logement/);
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Dans quelle ville voulez-vous acheter\u202f?', 'Quelle surface vous faut-il\u202f?']);
  await expect(page.getByRole('main').getByRole('listitem')).toHaveText(['Le logement à acquérir est comparé à la location du même logement.', 'Un déménagement prévu plus tard se décrit à part.']);
});

const jusquAuDepart = async (page: Page) => {
  await commencer(page);
  await repondreAuxEcrans(page, PARCOURS_SEUL.slice(0, 6));
};
const raisonsDeQuitter = (page: Page) => page.getByRole('group', { name: 'Pensez-vous quitter ce logement un jour\u202f?' }).getByRole('button');
const cochees = (page: Page) => raisonsDeQuitter(page).and(page.locator('[aria-pressed="true"]')).allTextContents();
const depart = (page: Page) => region(page, 'Départ');
const departPrevu = (page: Page) => depart(page).getByRole('combobox', { name: 'Départ prévu' });
const plusGrand = (page: Page) => region(page, 'Logement plus grand');

test('décrit un départ prévu, qui remplit sa section et compare tous ses scénarios', async ({ page }) => {
  await jusquAuDepart(page);
  await expect(page.getByText('7/9')).toBeVisible();
  await expect(titre(page)).toHaveText(/^Logement/);
  await expect(question(page, 'Pensez-vous quitter ce logement un jour\u202f?')).toBeVisible();
  expect(await cochees(page)).toEqual([]);
  await saisir(page, ['Pour vivre ailleurs']);
  await expect(page.getByText('7/11')).toBeVisible();
  await continuer(page).click();
  await expect(champ(page)).toHaveValue('59');
  await expect(champ(page)).toHaveAccessibleDescription('Au plus tard à 59\u00a0ans, pour un départ à la retraite à 64\u00a0ans. Valeur proposée');
  await saisir(page, ['50']);
  await continuer(page).click();
  await expect(page.getByText('9/11')).toBeVisible();
  await saisir(page, ['Lyon']);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await saisir(page, ['60']);
  await expect(page.getByRole('alert')).toHaveText('Changez la ville ou la surface\u202f: elles sont identiques à celles du logement à acquérir');
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['80']);
  await expect(page.getByRole('definition')).toHaveCount(3);
  await continuer(page).click();
  await saisir(page, ['Non']);
  await saisir(page, ['2800']);
  await avancer(page).click();
  await expect(titre(page)).toHaveText('Synthèse');
  await expect(raisons(page)).toHaveText(['Aucun bien locatif saisi']);
  await ouvrirSaisie(page, 'Logement');
  await expect(departPrevu(page)).toHaveValue('oui');
  await expect(depart(page).getByRole('combobox', { name: 'Ville' })).toHaveValue('Lyon');
  await expect(depart(page).getByRole('textbox', { name: 'Surface' })).toHaveValue('80');
  await expect(depart(page).getByRole('textbox', { name: 'Âge au départ' })).toHaveValue('50');
  await expect(depart(page).getByRole('textbox', { name: 'Prix d’achat' })).toHaveAccessibleDescription('Valeur proposée');
});

test('coche les deux raisons ensemble, et « Non » sans elles, au clavier', async ({ page }) => {
  await jusquAuDepart(page);
  await expect(raisonsDeQuitter(page)).toHaveText(['Non', 'Pour vivre ailleurs', 'Pour un logement plus grand']);
  const [non, ailleurs, plusGrandLogement] = [0, 1, 2].map((i) => raisonsDeQuitter(page).nth(i)) as [Locator, Locator, Locator];
  await expect(ailleurs).toHaveAccessibleName('Pour vivre ailleurs');
  await expect(page.getByRole('group', { name: /^Pensez-vous quitter/ })).toHaveAccessibleDescription('Vous pouvez choisir les deux raisons.');
  await expect(continuer(page)).toHaveCount(0);
  await ailleurs.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(plusGrandLogement).toBeFocused();
  await page.keyboard.press('Space');
  expect(await cochees(page)).toEqual(['Pour vivre ailleurs', 'Pour un logement plus grand']);
  await expect(page.getByText('7/13')).toBeVisible();
  await non.focus();
  await page.keyboard.press('Enter');
  await expect(titre(page)).toHaveText('Locatif, écran 8 sur 9');
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  expect(await cochees(page)).toEqual(['Non']);
  await plusGrandLogement.click();
  expect(await cochees(page)).toEqual(['Pour un logement plus grand']);
  await plusGrandLogement.click();
  expect(await cochees(page)).toEqual([]);
  await expect(continuer(page)).toHaveCount(0);
});

test('décrit un logement plus grand en acceptant la date proposée, qui remplit sa section', async ({ page }) => {
  await jusquAuDepart(page);
  await saisir(page, ['Pour un logement plus grand']);
  await continuer(page).click();
  await expect(question(page, 'À quel âge prendrez-vous un logement plus grand\u202f?')).toBeVisible();
  await expect(champ(page)).toHaveValue('59');
  await champ(page).fill('');
  await expect(champ(page)).toHaveAttribute('placeholder', '59');
  await page.keyboard.press('Enter');
  await expect(titre(page)).toHaveText('Logement, écran 9 sur 11');
  await saisir(page, ['60']);
  await expect(page.getByRole('alert')).toHaveText('Augmentez la surface ou le prix\u202f: ce logement n’est ni plus grand ni plus cher que le logement à acquérir');
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['80']);
  await expect(page.getByRole('definition')).toHaveCount(3);
  await continuer(page).click();
  await saisir(page, ['Non']);
  await saisir(page, ['2800']);
  await avancer(page).click();
  await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ })).toBeVisible();
  await ouvrirSaisie(page, 'Logement');
  await expect(departPrevu(page)).toHaveValue('non');
  await expect(plusGrand(page).getByRole('combobox', { name: 'Logement plus grand prévu' })).toHaveValue('oui');
  await expect(plusGrand(page).getByRole('textbox', { name: 'Âge au déménagement' })).toHaveValue('59');
  await expect(plusGrand(page).getByRole('textbox', { name: 'Surface' })).toHaveValue('80');
});

test('garde les résultats sans déménagement et les réponses quand on quitte avant la fin d’un projet @largeurs', async ({ page }) => {
  await remplirParcours(page, PARCOURS_SEUL);
  const resultats = await page.locator('[data-valeur]').allTextContents();
  await reprendreDepuis(page);
  for (let rang = 1; rang < 7; rang += 1) await continuer(page).click();
  await saisir(page, ['Pour vivre ailleurs', 'Pour un logement plus grand']);
  await continuer(page).click();
  await repondre(page, 8, ['50']);
  await quitter(page).click();
  for (const nom of ['Retraite', 'Synthèse']) {
    await onglet(page, nom).click();
    await expect(page.getByText('Les résultats ne comptent pas encore votre départ ni votre logement plus grand.')).toBeVisible();
    await expect(page.getByText('Il manque\u202f: Ville du logement après le départ, Surface du logement plus grand.')).toBeVisible();
    for (const largeur of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width: largeur, height: 844 });
      await expect.poll(() => debordement(page)).toEqual({ scroll: 0, dehors: [] });
    }
  }
  await expect(page.locator('[data-valeur]')).toHaveText(resultats);
  await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
  await expect(titre(page)).toHaveText('Logement, écran 9 sur 13');
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  await expect(champ(page)).toHaveValue('50');
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  expect(await cochees(page)).toEqual(['Pour vivre ailleurs', 'Pour un logement plus grand']);
});

const pretAPartir = async (page: Page, age: string, ...raisons: readonly string[]) => {
  await commencer(page);
  await repondreAuxEcrans(page, [['Une personne', age], ['4000'], ['30%'], ['60000', '10000'], ['1500'], ['Nantes', '50']]);
  await saisir(page, raisons);
};

test('demande à 59 ans l’âge de départ et le placement avant l’âge au départ', async ({ page }) => {
  await pretAPartir(page, '59', 'Pour vivre ailleurs');
  await continuer(page).click();
  await expect(question(page, /^À quel âge partirez-vous à la retraite/)).toBeVisible();
  await expect(titre(page)).toHaveText(/^Logement/);
  await saisir(page, ['64']);
  await continuer(page).click();
  await saisir(page, ['PEA']);
  await expect(page.getByRole('alert')).toHaveText('Un PEA demande au moins 5\u00a0ans entre le déménagement et la retraite');
  await expect(question(page, /^Où placez-vous/)).toBeVisible();
  await saisir(page, ['Assurance vie']);
  await expect(question(page, /^À quel âge partirez-vous vivre ailleurs/)).toBeVisible();
  await saisir(page, ['63']);
  await continuer(page).click();
  await saisir(page, ['Rennes', '60']);
  await continuer(page).click();
  await saisir(page, ['Non']);
  await saisir(page, ['1800']);
  await avancer(page).click();
  await expect(titre(page)).toHaveText('Synthèse');
  await expect(choixDuGroupe(page)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Meilleur scénario pour 2031' })).toBeVisible();
});

test('redemande dans le parcours une retraite déjà saisie qu’un départ rend trop proche, et la laisse corriger dès 320px', async ({ page }) => {
  await commencer(page);
  await repondre(page, 1, ['Une personne', '54']);
  await quitter(page).click();
  await ouvrirSaisie(page, 'Ménage');
  const menage = region(page, 'Ménage');
  await menage.getByRole('button', { name: 'Paramètres avancés' }).click();
  await menage.getByRole('textbox', { name: 'Départ à la retraite' }).fill('55');
  await menage.getByRole('combobox', { name: 'Placement boursier' }).selectOption('Assurance vie');
  await reprendre(page).click();
  for (const [i, r] of [['4000'], ['30%'], ['60000', '10000'], ['1500'], ['Nantes', '50']].entries()) await repondre(page, i + 2, r);
  await saisir(page, ['Pour vivre ailleurs']);
  await continuer(page).click();
  const retraite = question(page, /^À quel âge partirez-vous à la retraite/);
  await expect(retraite).toBeVisible();
  await expect(champ(page)).toHaveValue('55');
  await expect(page.getByRole('alert')).toHaveText('Au moins 2\u00a0ans après votre âge actuel avec un déménagement');
  await expect(continuer(page)).toBeDisabled();
  await page.setViewportSize({ width: 320, height: 844 });
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  await champ(page).fill('');
  await expect(retraite).toBeVisible();
  await expect(page.getByText(/âge légal/)).toHaveCount(0);
  await champ(page).fill('62');
  await expect(retraite).toBeVisible();
  await continuer(page).click();
  await expect(question(page, /^À quel âge partirez-vous vivre ailleurs/)).toBeVisible();
  await expect(champ(page)).toHaveValue('61');
});

test('refuse à 69 ans tout projet et dit quoi répondre', async ({ page }) => {
  await pretAPartir(page, '69', 'Pour vivre ailleurs', 'Pour un logement plus grand');
  await expect(question(page, /^Pensez-vous quitter/)).toBeVisible();
  await expect(page.getByRole('alert')).toHaveText(/^À 69\u00a0ans, répondez « Non »/);
  await expect(continuer(page)).toHaveCount(0);
  await saisir(page, ['Non']);
  await expect(titre(page)).toHaveText(/^Locatif/);
});

test('garde d’accord la réponse du parcours et la section Départ, quel que soit l’endroit modifié', async ({ page }) => {
  await remplirParcours(page, PARCOURS_SEUL);
  await reprendreDepuis(page);
  await expect(page.getByText('1/9')).toBeVisible();
  await quitter(page).click();
  await section(page, 'Logement').check();
  await expect(depart(page).locator('[data-etat]')).toHaveCount(1);
  await departPrevu(page).selectOption('Oui');
  await depart(page).getByRole('combobox', { name: 'Ville' }).selectOption('Nice');
  await expect(depart(page).getByRole('textbox', { name: 'Surface' })).toHaveAccessibleDescription('Valeur proposée');
  await depart(page).getByRole('textbox', { name: 'Surface' }).fill('80');
  await onglet(page, 'Synthèse').click();
  await expect(raisons(page)).toHaveText(['Aucun bien locatif saisi']);
  await reprendreDepuis(page);
  await expect(page.getByText('8/11')).toBeVisible();
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  expect(await cochees(page)).toEqual(['Pour vivre ailleurs']);
  await saisir(page, ['Non']);
  await expect(page.getByText('8/9')).toBeVisible();
  await continuer(page).click();
  await avancer(page).click();
  await expect(raisons(page)).toHaveText(['Aucun bien locatif saisi']);
  await ouvrirSaisie(page, 'Logement');
  await expect(departPrevu(page)).toHaveValue('non');
  await expect(depart(page).locator('[data-etat]')).toHaveCount(1);
  await departPrevu(page).selectOption('Oui');
  await expect(depart(page).getByRole('textbox', { name: 'Surface' })).toHaveValue('80');
});

test('prévoit un logement plus grand sans départ, dans la même ville @largeurs', async ({ page }) => {
  await remplirParcours(page, PARCOURS_SEUL);
  await ouvrirSaisie(page, 'Logement');
  for (const projet of [depart(page), plusGrand(page)]) await expect(projet.locator('[data-etat]')).toHaveCount(1);
  await plusGrand(page).getByRole('combobox', { name: 'Logement plus grand prévu' }).selectOption('Oui');
  await expect(depart(page).locator('[data-etat]')).toHaveCount(1);
  await expect(plusGrand(page).getByRole('combobox', { name: 'Ville' })).toHaveCount(0);
  const age = plusGrand(page).getByRole('textbox', { name: 'Âge au déménagement' });
  await expect(age).toHaveValue('59');
  await expect(age).toHaveAccessibleDescription('Valeur proposée');
  const surface = plusGrand(page).getByRole('textbox', { name: 'Surface' });
  await surface.fill('60');
  await expect(plusGrand(page).getByRole('alert')).toHaveText('Augmentez la surface ou le prix\u202f: ce logement n’est ni plus grand ni plus cher que le logement à acquérir');
  await surface.fill('80');
  await expect(plusGrand(page).getByRole('alert')).toHaveCount(0);
  await age.fill('45');
  await plusGrand(page).getByRole('button', { name: 'Paramètres avancés' }).click();
  for (const largeur of [320, page.viewportSize()!.width]) {
    await page.setViewportSize({ width: largeur, height: 700 });
    await expect.poll(() => debordement(page)).toEqual({ scroll: 0, dehors: [] });
  }
  await onglet(page, 'Synthèse').click();
  await expect(raisons(page)).toHaveText(['Aucun bien locatif saisi']);
  await expect(page.getByText(/à la retraite/i).filter({ visible: true })).toHaveCount(0);
  await reprendreDepuis(page);
  await expect(page.getByText('1/11')).toBeVisible();
});

const jusquAuLocatif = async (page: Page) => {
  await commencer(page);
  await repondreAuxEcrans(page, PARCOURS_SEUL.slice(0, 7));
};
const reponse = (page: Page, nom: string) => page.getByRole('button', { name: nom, exact: true });
const biens = (page: Page) => page.getByRole('region', { name: /^(Bien locatif \d|Studio)$/ });

test('décrit un bien locatif, le crée dans la Saisie et compare ses scénarios', async ({ page }) => {
  await jusquAuLocatif(page);
  await expect(titre(page)).toHaveText('Locatif, écran 8 sur 9');
  await expect(question(page, 'Envisagez-vous d’acheter un bien pour le louer\u202f?')).toBeVisible();
  for (const nom of ['Oui', 'Non']) await expect(reponse(page, nom)).toHaveAttribute('aria-pressed', 'false');
  await saisir(page, ['Oui']);
  await expect(titre(page)).toHaveText('Locatif, écran 9 sur 10');
  await expect(continuer(page)).toBeDisabled();
  await saisir(page, ['Lyon', '5']);
  await expect(page.getByRole('alert')).toHaveText('Entre 9\u202fm² et 400\u202fm²');
  await saisir(page, ['30']);
  await expect(page.getByRole('term')).toHaveText(['Prix d’achat, valeur proposée', 'Loyer perçu, valeur proposée', 'Taxe foncière, valeur proposée']);
  await expect(page.getByRole('definition')).toHaveText(['134\u202f000€', '450€/mois', '460€/an']);
  await continuer(page).click();
  await saisir(page, ['2800']);
  await avancer(page).click();
  await expect(page.getByRole('list', { name: 'Scénarios' })).toContainText('Locataire + bien locatif');
  await expect(raisons(page)).toHaveCount(0);
  await ouvrirSaisie(page, 'Locatifs');
  await expect(biens(page)).toHaveCount(1);
  await expect(biens(page).getByRole('combobox', { name: 'Ville type' })).toHaveValue('Lyon');
  await expect(biens(page).getByRole('textbox', { name: 'Surface' })).toHaveValue('30');
  await expect(biens(page).getByRole('textbox', { name: 'Prix d’achat' })).toHaveAccessibleDescription('Valeur proposée');
});

test('garde les résultats quand on quitte le parcours entre « Oui » et la surface', async ({ page }) => {
  await remplirParcours(page, PARCOURS_SEUL);
  const resultats = await page.locator('[data-valeur]').allTextContents();
  await reprendreDepuis(page);
  for (let rang = 1; rang < 8; rang += 1) await continuer(page).click();
  await expect(reponse(page, 'Non')).toHaveAttribute('aria-pressed', 'true');
  await saisir(page, ['Oui']);
  await saisir(page, ['Lyon']);
  await quitter(page).click();
  await section(page, 'Locatifs').check();
  await expect(biens(page)).toHaveCount(0);
  await onglet(page, 'Synthèse').click();
  await expect(page.locator('[data-valeur]')).toHaveText(resultats);
  await reprendreDepuis(page);
  await expect(titre(page)).toHaveText('Locatif, écran 8 sur 9');
  for (const nom of ['Oui', 'Non']) await expect(reponse(page, nom)).toHaveAttribute('aria-pressed', 'false');
});

test('garde le bien créé dans le parcours quand sa surface est vidée, puis demande l’accord avant de le supprimer', async ({ page }) => {
  await jusquAuLocatif(page);
  await repondre(page, 8, ['Oui']);
  await saisir(page, ['Lyon', '30']);
  await champ(page).fill('');
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  await saisir(page, ['Non']);
  await expect(titre(page)).toHaveText('Supprimer votre bien locatif\u202f?');
  await quitter(page).click();
  await section(page, 'Locatifs').check();
  await expect(biens(page)).toHaveCount(1);
  await expect(biens(page).getByRole('combobox', { name: 'Ville type' })).toHaveValue('Lyon');
});

test('demande la cotisation foncière d’un bien trop grand pour en proposer une', async ({ page }) => {
  await jusquAuLocatif(page);
  await repondre(page, 8, ['Oui']);
  await repondre(page, 9, ['Paris', '300']);
  await expect(question(page, /cotisation foncière/)).toBeVisible();
  await repondre(page, 10, ['900']);
  await saisir(page, ['2800']);
  await avancer(page).click();
  await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ })).toBeVisible();
});

test('garde les biens de la Saisie tant que leur suppression n’est pas acceptée @largeurs', async ({ page }) => {
  await remplirSaisie(page);
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  await biens(page).nth(1).getByRole('combobox', { name: 'Ville type' }).selectOption('Lyon');
  await biens(page).nth(1).getByRole('textbox', { name: 'Surface' }).fill('30');
  await section(page, 'Logement').check();
  await depart(page).getByRole('combobox', { name: 'Ville' }).selectOption('Moyenne nationale');
  const avant = await stockage(page);
  await reprendre(page).click();
  for (let rang = 1; rang < 10; rang += 1) await continuer(page).click();
  await expect(reponse(page, 'Oui')).toHaveAttribute('aria-pressed', 'true');
  for (const largeur of [320, page.viewportSize()!.width]) {
    await page.setViewportSize({ width: largeur, height: 568 });
    await saisir(page, ['Non']);
    await expect(titre(page)).toHaveText('Supprimer vos biens locatifs\u202f?');
    await expect(titre(page)).toBeFocused();
    await expect(page.getByRole('main').getByRole('listitem')).toHaveText(['Studio', 'Bien locatif 2']);
    await expect(reponse(page, 'Garder mes biens')).toBeInViewport({ ratio: 1 });
    expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
    expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
    expect(await textesSous12px(page)).toBe(0);
    await reponse(page, 'Garder mes biens').click();
    await expect(reponse(page, 'Oui')).toHaveAttribute('aria-pressed', 'true');
  }
  expect(await stockage(page)).toBe(avant);
  await continuer(page).click();
  await expect(page.getByRole('main').getByRole('listitem').first()).toHaveText('Cet écran porte sur « Studio ».');
  await expect(champ(page)).toHaveValue('25');
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  await saisir(page, ['Non']);
  await quitter(page).click();
  expect(await stockage(page)).toBe(avant);
  await section(page, 'Locatifs').check();
  await expect(biens(page)).toHaveCount(2);
});

test('supprime les biens après accord et garde d’accord le parcours et la Saisie', async ({ page }) => {
  await jusquAuLocatif(page);
  await repondre(page, 8, ['Oui']);
  await repondre(page, 9, ['Lyon', '30']);
  for (let i = 0; i < 2; i += 1) await page.getByRole('button', { name: 'Écran précédent' }).click();
  await saisir(page, ['Non']);
  await expect(titre(page)).toHaveText('Supprimer votre bien locatif\u202f?');
  await reponse(page, 'Supprimer ce bien').click();
  await expect(page.getByText('9/9')).toBeVisible();
  await saisir(page, ['2800']);
  await avancer(page).click();
  await expect(raisons(page)).toHaveText(['Aucun bien locatif saisi']);
  await reprendreDepuis(page);
  await expect(page.getByText('1/9')).toBeVisible();
  await quitter(page).click();
  await section(page, 'Locatifs').check();
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  await reprendre(page).click();
  await expect(titre(page)).toHaveText('Locatif, écran 9 sur 10');
  await page.getByRole('button', { name: 'Écran précédent' }).click();
  await expect(reponse(page, 'Oui')).toHaveAttribute('aria-pressed', 'true');
  await quitter(page).click();
  await biens(page).getByRole('button', { name: 'Retirer' }).click();
  await reprendre(page).click();
  await expect(titre(page)).toHaveText('Locatif, écran 8 sur 9');
  await expect(reponse(page, 'Non')).toHaveAttribute('aria-pressed', 'false');
});

test('ramène à la section de départ quand on quitte le parcours repris depuis la Saisie', async ({ page }) => {
  await remplirSaisie(page);
  for (const nom of ['Logement', 'Locatifs', 'Marché', 'Ménage']) {
    await section(page, nom).check();
    await reprendre(page).click();
    await quitter(page).click();
    await expect(section(page, nom)).toBeChecked();
  }
  await region(page, 'Ménage').getByRole('textbox', { name: 'Âge moyen' }).fill('');
  await section(page, 'Marché').check();
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
  await quitter(page).click();
  await expect(section(page, 'Ménage')).toBeChecked();
});

test('donne le focus au titre du nouvel écran, ou à son champ', async ({ page }) => {
  await page.goto('/');
  await expect(titre(page)).not.toBeFocused();
  await quitter(page).click();
  await expect(titre(page)).toHaveText('Saisie');
  await expect(titre(page)).toBeFocused();
  await reprendre(page).click();
  await expect(titre(page)).toHaveText('Bienvenue');
  await expect(titre(page)).toBeFocused();
  await expect(titre(page)).toHaveCSS('outline-style', 'none');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(titre(page)).toHaveText('Vous, écran 1 sur 9');
  await expect(titre(page)).toBeFocused();
  await repondre(page, 1, ['Une personne', '41']);
  await expect(champ(page)).toBeFocused();
  await champ(page).fill('3000');
  await quitter(page).click();
  await expect(titre(page)).toBeFocused();
  await reprendre(page).click();
  await expect(page.getByText('3/9')).toBeVisible();
  await expect(titre(page)).toBeFocused();
  await quitter(page).click();
  await onglet(page, 'Scénarios').click();
  await expect(titre(page)).toHaveText('Scénarios');
  await expect(titre(page)).not.toBeFocused();
});

test('reprend un parcours complet au premier écran et le quitte sans modifier la saisie', async ({ page }) => {
  await remplirSaisie(page);
  await section(page, 'Logement').check();
  await depart(page).getByRole('combobox', { name: 'Ville' }).selectOption('Moyenne nationale');
  await section(page, 'Marché').check();
  await page.getByRole('textbox', { name: 'Inflation' }).fill('3');
  const avant = await stockage(page);
  await reprendre(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('1/12')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Deux personnes' })).toHaveAttribute('aria-pressed', 'true');
  await expect(champ(page)).toHaveValue('32');
  await continuer(page).click();
  await expect(champ(page).nth(1)).toHaveValue('2\u202f800');
  await quitter(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Saisie');
  expect(await stockage(page)).toBe(avant);
  await section(page, 'Marché').check();
  await expect(page.getByRole('textbox', { name: 'Inflation' })).toHaveValue('3');
});

test('reprend un parcours incomplet au premier écran sans réponse et ouvre la Synthèse à la fin', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Logement');
  await region(page, 'Logement à acquérir').getByRole('textbox', { name: 'Surface' }).fill('');
  await reprendre(page).click();
  await expect(page.getByText('6/9')).toBeVisible();
  await saisir(page, ['70']);
  await continuer(page).click();
  await expect(page.getByRole('button', { name: 'Non', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await continuer(page).click();
  await expect(titre(page)).toHaveText(/^Locatif/);
  await expect(page.getByRole('button', { name: 'Non', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await continuer(page).click();
  await avancer(page).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Synthèse');
});

test('invite à remplir la saisie sur la Synthèse et la Retraite tant qu’elle est vide', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quitter le parcours' }).click();
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(nom);
    await expect(page.getByText('Renseignez votre situation pour comparer les scénarios.')).toBeVisible();
    await expect(page.locator('[data-valeur]')).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'Remplir ma saisie' }).click();
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(question(page, /^Combien êtes-vous à acheter/)).toBeVisible();
});

test('retire les résultats dès que la saisie devient invalide et ramène au bon champ', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Logement');
  const surface = region(page, 'Logement à acquérir').getByRole('textbox', { name: 'Surface' });
  await surface.fill('5');
  await expect(region(page, 'Logement à acquérir').getByText('Entre 9\u202fm² et 400\u202fm²')).toBeVisible();
  for (const nom of ['Synthèse', 'Retraite']) {
    await onglet(page, nom).click();
    await expect(page.locator('[data-valeur]')).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'À corriger' })).toContainText('Surface');
  }
  await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
  await expect(section(page, 'Logement')).toBeChecked();
  await expect(surface).toHaveValue('5');
  await expect(surface).toHaveAttribute('aria-invalid', 'true');
  await surface.fill('');
  await onglet(page, 'Synthèse').click();
  await expect(page.getByText('Il manque\u202f: Surface.')).toBeVisible();
});

test('ouvre les paramètres avancés quand une réponse y manque ou y est refusée', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Ménage');
  const menage = region(page, 'Ménage');
  await expect(menage.getByRole('textbox', { name: 'Départ à la retraite' })).toBeHidden();
  await menage.getByRole('textbox', { name: 'Âge moyen' }).fill('62');
  await expect(menage.getByRole('textbox', { name: 'Départ à la retraite' })).toBeVisible();
  await expect(menage.getByRole('textbox', { name: 'Départ à la retraite' })).toHaveValue('');
  await menage.getByRole('textbox', { name: 'Départ à la retraite' }).fill('66');
  await menage.getByRole('combobox', { name: 'Placement boursier' }).selectOption('pea');
  await expect(menage.getByRole('alert')).toHaveText(/^Un PEA demande au moins 5\u00a0ans avant la retraite$/);
});

const retablir = (r: Locator) => r.getByRole('button', { name: 'Rétablir les valeurs proposées' });

test('rétablit toutes les valeurs proposées d’une section en une fois', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Logement');
  const acquisition = region(page, 'Logement à acquérir');
  const prix = acquisition.getByRole('textbox', { name: 'Prix d’achat' });
  await expect(prix).toHaveValue('199\u202f000');
  await expect(prix).toHaveAccessibleDescription('Valeur proposée');
  const grisee = await couleur(prix);
  await prix.fill('250000');
  await expect(prix).toHaveAccessibleDescription('');
  expect(await couleur(prix)).not.toBe(grisee);
  const loyer = acquisition.getByRole('textbox', { name: 'Loyer du même logement' });
  await loyer.fill('900');
  await expect(loyer).toHaveAccessibleDescription('Hors charges');
  await expect(page.getByRole('button', { name: /^Rétablir/ })).toHaveCount(1);
  await retablir(acquisition).click();
  await expect(prix).toHaveValue('199\u202f000');
  await expect(loyer).toHaveAccessibleDescription('Hors charges Valeur proposée');
  await expect(acquisition.getByRole('textbox', { name: 'Surface' })).toHaveValue('60');
  await expect(acquisition.getByRole('combobox', { name: 'Ville type' })).toHaveValue('Moyenne nationale');
  await expect(retablir(acquisition)).toHaveCount(0);
});

test('écrit en blanc et en gras ce que le ménage a saisi, sans autre marque', async ({ page }) => {
  await remplirSaisie(page);
  const studio = region(page, 'Studio');
  const affichee = (nom: string) => studio.locator('[data-etat]').filter({ has: page.getByLabel(nom, { exact: true }) }).locator('[data-valeur-saisie]');
  const blanc = await studio.getByRole('heading').evaluate((e) => getComputedStyle(e).color);
  for (const nom of ['Nom', 'Ville type', 'Surface', 'Prix d’achat']) {
    await expect(affichee(nom)).toHaveCSS('color', blanc);
    await expect(affichee(nom)).toHaveCSS('font-weight', '600');
  }
  for (const nom of ['Régime fiscal', 'Frais de garantie']) await expect(affichee(nom)).not.toHaveCSS('color', blanc);
  await expect(page.getByRole('main')).not.toContainText('Modifié');
  await expect(page.locator('[data-personnalisee]')).toHaveCount(0);
  await animationsFinies(page);
  expect(await contrastesInsuffisants(page, 'main')).toEqual([]);
});

test('retrouve la seule valeur proposée d’un champ vidé', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Ménage');
  const menage = region(page, 'Ménage');
  await menage.getByRole('button', { name: 'Paramètres avancés' }).click();
  const duree = menage.getByRole('textbox', { name: 'Durée de la retraite' });
  const mode = menage.getByRole('combobox', { name: 'Revenu du patrimoine' });
  await expect(mode.getByRole('option', { name: /^Valeur proposée/ })).toHaveCount(0);
  await duree.fill('30');
  await mode.selectOption('capital-preserve');
  await expect(mode).toHaveAccessibleDescription('Vous ne dépensez que les gains au-delà de l’inflation. Une baisse des marchés réduit votre capital');
  await duree.fill('');
  await duree.blur();
  await expect(duree).toHaveValue('26');
  await expect(mode).toHaveValue('capital-preserve');
  await mode.selectOption({ label: 'Valeur proposée\u202f: Rente' });
  await expect(mode).toHaveValue('rente');
  await expect(mode).toHaveAccessibleDescription('Vous dépensez tous vos placements au cours de la retraite Valeur proposée');
  await expect(retablir(menage)).toHaveCount(0);
});

test('distingue les quatre états d’une ligne sans la couleur', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Locatifs');
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  const bien = region(page, 'Bien locatif 1');
  const ligne = (nom: string) => bien.locator('[data-etat]').filter({ has: page.getByLabel(nom, { exact: true }) });
  await expect(ligne('Surface')).toHaveAttribute('data-etat', 'a-remplir');
  await expect(bien.getByRole('textbox', { name: 'Surface' })).toHaveAttribute('placeholder', 'Saisir');
  await expect(ligne('Ville type')).toContainText('Choisir');
  await bien.getByRole('combobox', { name: 'Ville type' }).selectOption('Lyon');
  await bien.getByRole('textbox', { name: 'Surface' }).fill('30');
  await expect(ligne('Surface')).toHaveAttribute('data-etat', 'saisie');
  await expect(ligne('Prix d’achat')).toHaveAttribute('data-etat', 'proposee');
  await bien.getByRole('textbox', { name: 'Prix d’achat' }).fill('90000');
  await expect(ligne('Prix d’achat')).toHaveAttribute('data-etat', 'saisie');
  await bien.getByRole('textbox', { name: 'Prix d’achat' }).fill('5');
  await expect(ligne('Prix d’achat')).toHaveAttribute('data-etat', 'refusee');
  await expect(ligne('Prix d’achat').getByRole('alert').locator('svg')).toBeVisible();
  await expect(ligne('Prix d’achat').getByRole('alert')).toHaveText(/^Entre 10/);
  const epaisseur = (nom: string) => bien.getByRole('textbox', { name: nom }).evaluate((e) => Number(getComputedStyle(e).fontWeight));
  expect(await epaisseur('Surface')).toBeGreaterThan(await epaisseur('Loyer perçu'));
  await retablir(bien).click();
  await expect(bien.getByRole('textbox', { name: 'Surface' })).toHaveValue('30');
  await bien.getByRole('textbox', { name: 'Nom' }).fill('Studio');
  await expect(retablir(region(page, 'Studio'))).toHaveCount(0);
});

for (const geste of ['choisir', 'rétablir'] as const) {
  test(`garde les résultats quand ${geste} le régime fait réapparaître un mobilier refusé`, async ({ page }) => {
    await remplirSaisie(page);
    const studio = region(page, 'Studio');
    const regime = studio.getByRole('combobox', { name: 'Régime fiscal' });
    await section(page, 'Marché').click();
    await page.getByRole('button', { name: /^Paramètres avancés/ }).click();
    const mobilier = page.getByRole('textbox', { name: 'Mobilier d’un meublé' });
    const defaut = await mobilier.inputValue();
    await mobilier.fill('60000');
    await section(page, 'Locatifs').click();
    await regime.selectOption('reel-foncier');
    if (geste === 'choisir') await regime.selectOption('lmnp-reel');
    else await retablir(studio).click();
    await onglet(page, 'Synthèse').click();
    await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ })).toBeVisible();
    await onglet(page, 'Saisie').click();
    await section(page, 'Marché').click();
    await page.getByRole('button', { name: /^Paramètres avancés/ }).click();
    await expect(mobilier).toHaveValue(defaut);
  });
}

test('rétablit en un clic une cotisation foncière refusée que le régime rétabli fait réapparaître', async ({ page }) => {
  await remplirSaisie(page);
  const studio = region(page, 'Studio');
  const regime = studio.getByRole('combobox', { name: 'Régime fiscal' });
  const cfe = studio.getByRole('textbox', { name: 'Cotisation foncière (CFE)' });
  await cfe.fill('60000');
  await regime.selectOption('reel-foncier');
  await expect(cfe).toHaveCount(0);
  await retablir(studio).click();
  await expect(regime).toHaveValue('automatique');
  await expect(cfe).toHaveAccessibleDescription('Valeur proposée');
  await expect(retablir(studio)).toHaveCount(0);
  await onglet(page, 'Synthèse').click();
  await expect(page.getByRole('region', { name: /^Meilleur scénario pour/ })).toBeVisible();
});

test('n’affiche ni source, ni date, ni origine dans la saisie', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Locatifs');
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  await page.getByRole('combobox', { name: 'Ville type' }).selectOption('Lyon');
  await page.getByRole('textbox', { name: 'Surface' }).fill('30');
  await ouvrirSaisie(page, 'Logement');
  await departPrevu(page).selectOption('Oui');
  await depart(page).getByRole('combobox', { name: 'Ville' }).selectOption('Nice');
  await plusGrand(page).getByRole('combobox', { name: 'Logement plus grand prévu' }).selectOption('Oui');
  await plusGrand(page).getByRole('textbox', { name: 'Surface' }).fill('80');
  for (const nom of ['Ménage', 'Logement', 'Locatifs']) {
    await section(page, nom).check();
    for (const repli of await page.getByRole('button', { name: 'Paramètres avancés' }).all()) await repli.click();
    await expect(page.locator('[data-etat="proposee"]').first()).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText(ORIGINES);
  }
});

test('garde les précisions utiles au choix, valeur proposée ou saisie', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Locatifs');
  await page.getByRole('button', { name: 'Ajouter un bien locatif' }).click();
  const regime = page.getByRole('combobox', { name: 'Régime fiscal' });
  const precision = 'Automatique\u202f: le plus avantageux par scénario';
  await expect(regime).toHaveAccessibleDescription(`${precision} Valeur proposée`);
  await regime.selectOption('micro-bic');
  await expect(regime).toHaveAccessibleDescription(precision);
  await page.getByRole('button', { name: 'Paramètres avancés' }).click();
  await expect(page.getByRole('textbox', { name: 'Part du terrain' })).toHaveAccessibleDescription('Pas d’amortissement pour le terrain Valeur proposée');
  await ouvrirSaisie(page, 'Logement');
  await expect(region(page, 'Logement à acquérir').getByRole('textbox', { name: 'Loyer du même logement' })).toHaveAccessibleDescription('Hors charges Valeur proposée');
});

test('partage le marché et la retraite entre les feuilles et la saisie', async ({ page }) => {
  await remplirParcours(page);
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  await page.getByRole('dialog').getByRole('textbox', { name: 'Inflation' }).fill('3');
  await page.keyboard.press('Escape');
  await onglet(page, 'Retraite').click();
  await page.getByRole('button', { name: /^Mode/ }).click();
  await page.getByRole('slider', { name: 'Départ à la retraite' }).fill('66');
  await page.getByRole('radio', { name: 'Capital préservé' }).check();
  await page.keyboard.press('Escape');
  await ouvrirSaisie(page, 'Marché');
  const inflation = page.getByRole('textbox', { name: 'Inflation' });
  await expect(inflation).toHaveValue('3');
  await inflation.fill('1');
  await section(page, 'Ménage').check();
  await page.getByRole('button', { name: 'Paramètres avancés' }).click();
  const depart = page.getByRole('textbox', { name: 'Départ à la retraite' });
  await expect(depart).toHaveValue('66');
  await expect(page.getByRole('combobox', { name: 'Revenu du patrimoine' })).toHaveValue('capital-preserve');
  await depart.fill('65');
  await onglet(page, 'Retraite').click();
  await page.getByRole('button', { name: /^Mode/ }).click();
  await expect(page.getByRole('slider', { name: 'Départ à la retraite' })).toHaveValue('65');
  await page.keyboard.press('Escape');
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: /^Hypothèses de marché/ }).click();
  await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Inflation' })).toHaveValue('1');
});

test('ajoute trois biens locatifs au plus et force le régime de l’un d’eux', async ({ page }) => {
  await remplirSaisie(page);
  await page.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('reel-foncier');
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Détail\u202f: Locataire + bien locatif' }).click();
  await expect(page.getByRole('dialog').getByText('Nu, réel', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await ouvrirSaisie(page, 'Locatifs');
  const ajouter = page.getByRole('button', { name: 'Ajouter un bien locatif' });
  await ajouter.click();
  await ajouter.click();
  await expect(ajouter).toHaveCount(0);
  await region(page, 'Bien locatif 2').getByRole('button', { name: 'Retirer' }).click();
  await expect(ajouter).toBeVisible();
});

test('propose la cotisation foncière d’un meublé et l’affiche dans le détail', async ({ page }) => {
  await remplirSaisie(page);
  const studio = region(page, 'Studio');
  const cfe = studio.getByRole('textbox', { name: 'Cotisation foncière (CFE)' });
  await expect(cfe).toHaveValue('169');
  await expect(cfe).toHaveAccessibleDescription('Valeur proposée');
  await studio.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('reel-foncier');
  await expect(cfe).toHaveCount(0);
  await studio.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('lmnp-reel');
  await expect(cfe).toHaveValue('169');
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Détail\u202f: Locataire + bien locatif' }).click();
  await expect(page.getByRole('dialog').getByText('Cotisation foncière en 2e année')).toBeVisible();
});

test('aligne valeurs et unités sur le bord droit sans déborder @largeurs', async ({ page }) => {
  await remplirSaisie(page);
  for (const nom of ['Ménage', 'Logement', 'Locatifs', 'Marché']) {
    await section(page, nom).check();
    for (const b of await page.getByRole('button', { name: 'Paramètres avancés' }).all()) if ((await b.getAttribute('aria-expanded')) === 'false') await b.click();
    expect(await debordement(page), nom).toEqual({ scroll: 0, dehors: [] });
    expect(await textesSous12px(page), nom).toBe(0);
    const unites = await bords(page.locator('input:visible + [data-unite]'));
    expect(unites.length, nom).toBeGreaterThan(3);
    expect(ecart(unites.map((r) => r.right)), nom).toBeLessThan(0.5);
  }
});

test('refuse un montant ambigu en montrant l’écriture attendue', async ({ page }) => {
  await remplirParcours(page);
  await ouvrirSaisie(page, 'Ménage');
  const budget = region(page, 'Ménage').getByRole('textbox', { name: 'Budget logement et épargne' });
  await budget.fill('2.800');
  await expect(page.getByRole('alert')).toHaveText('Écrivez 2800 ou 2,8');
  await budget.blur();
  await expect(budget).toHaveValue('2.800');
  await budget.fill('2800');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('demande l’âge de départ à 60 ans dans le parcours', async ({ page }) => {
  await commencer(page);
  await repondreAuxEcrans(page, [['Une personne', '60'], ['4000'], ['30%'], ['200000', '10000'], ['2000'], ['Lyon', '50'], ['Non'], ['Non'], ['1500']]);
  await expect(page.getByText('10/10')).toBeVisible();
  await expect(titre(page)).toHaveText(/^Retraite/);
  await expect(question(page, /^À quel âge partirez-vous à la retraite/)).toBeVisible();
  await champ(page).pressSequentially('66');
  await avancer(page).click();
  await expect(page.getByRole('region', { name: 'Meilleur scénario pour 2032' })).toBeVisible();
});

test('détaille le taux saisi, le passage au réel et les régimes comparés', async ({ page }) => {
  await remplirSaisie(page);
  const studio = region(page, 'Studio');
  await studio.getByRole('textbox', { name: 'Loyer perçu' }).fill('1300');
  await studio.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('micro-foncier');
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Détail\u202f: Locataire + bien locatif' }).click();
  const feuille = page.getByRole('dialog');
  await expect(feuille.getByText('3,72%', { exact: true })).toBeVisible();
  await expect(feuille.getByText('Nu, micro-foncier', { exact: true })).toBeVisible();
  await expect(feuille.getByText('Régime fiscal dès 2028', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(region(page, 'Scénarios non proposés').getByRole('listitem')).toHaveText('Loyers au-delà du plafond du micro-foncier');
  await onglet(page, 'Saisie').click();
  await section(page, 'Locatifs').check();
  await studio.getByRole('textbox', { name: 'Loyer perçu' }).fill('1400');
  await expect(studio.getByRole('alert')).toHaveText(/^Réservé aux loyers de 15\u202f000€ par an au plus/);
  await studio.getByRole('combobox', { name: 'Régime fiscal' }).selectOption('automatique');
  await onglet(page, 'Synthèse').click();
  await page.getByRole('button', { name: 'Détail\u202f: Résidence principale puis locatif' }).click();
  await expect(feuille.getByText('Nu, réel', { exact: true })).toBeVisible();
  await expect(feuille.getByText('Nu seulement', { exact: true })).toBeVisible();
});

test('dit sans projet ni locatif que les frais de garantie ne valent pas pour un achat différé @largeurs', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await section(page, 'Logement').check();
  const acquisition = page.getByRole('region', { name: 'Logement à acquérir' });
  await acquisition.getByRole('button', { name: 'Paramètres avancés' }).click();
  const garantie = acquisition.getByRole('textbox', { name: 'Frais de garantie' });
  await garantie.fill('8000');
  await expect(garantie).toHaveAccessibleDescription('Pour un achat dès maintenant, recalculés pour un achat différé');
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
});
