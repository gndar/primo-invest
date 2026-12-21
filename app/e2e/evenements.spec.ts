import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies, bords, positionDeLAnnee } from './outils';
import { imposerStagnation, ouvrirOnglet } from './remplir';

const FENETRE = { debut: 2027, fin: 2083 };
const ACHAT = 'Acheter la résidence principale';
const LOCATIF = 'Locataire + bien locatif';
const LOCATAIRE = 'Rester locataire';

const graphique = (page: Page) => page.getByRole('region', { name: /^Patrimoine net liquidable en/ });
const figure = (page: Page) => graphique(page).locator('figure');
const bouton = (page: Page, nom: string) => page.getByRole('list', { name: 'Scénarios' }).locator(`li[data-id="${nom}"]`).getByRole('button').first();
const legende = (page: Page, nom: string) => graphique(page).getByRole('listitem').filter({ has: page.locator('[data-nom]', { hasText: nom }) });
const lus = (page: Page) => graphique(page).locator('[data-evenements]');
const communs = (page: Page) => graphique(page).getByRole('status').locator('[data-evenements]');
const pointsCommuns = (page: Page) => figure(page).locator('.point-commun circle');
const pointsDe = (page: Page, nom: string) => figure(page).locator(`.point-evenement.courbe-${nom.replace(/[^a-z0-9]/gi, '-')}`);

async function afficher(page: Page, noms: readonly string[]) {
  const presses = page.getByRole('list', { name: 'Scénarios' }).locator('li[data-id]:has([aria-pressed="true"])');
  for (const nom of noms) if ((await bouton(page, nom).getAttribute('aria-pressed')) === 'false') await bouton(page, nom).click();
  for (const nom of await presses.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.id ?? ''))) if (!noms.includes(nom)) await bouton(page, nom).click();
  for (const nom of noms) if ((await bouton(page, nom).getAttribute('aria-pressed')) === 'false') await bouton(page, nom).click();
  await expect(presses).toHaveCount(noms.length);
  await expect(figure(page).locator('.recharts-line')).toHaveCount(noms.length);
  await animationsFinies(page);
}

async function ouvrir(page: Page, noms = [LOCATAIRE, LOCATIF, ACHAT]) {
  await ouvrirOnglet(page, 'Synthèse');
  await imposerStagnation(page, 2040, 10);
  await afficher(page, noms);
}

async function lire(page: Page, annee: number) {
  const { x, y } = await positionDeLAnnee(figure(page), annee, FENETRE);
  await page.mouse.move(x, y);
  await expect(graphique(page).getByRole('heading')).toHaveText(`Patrimoine net liquidable en ${annee}`);
}

const centres = async (points: ReturnType<typeof pointsCommuns>) => (await bords(points)).map((r) => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 })).sort((a, b) => a.x - b.x);

async function verifierAnnees(page: Page, points: ReturnType<typeof pointsCommuns>, annees: readonly number[]) {
  await expect(points).toHaveCount(annees.length);
  const obtenus = await centres(points);
  for (const [i, annee] of annees.entries()) expect(Math.abs(obtenus[i]!.x - (await positionDeLAnnee(figure(page), annee, FENETRE)).x), String(annee)).toBeLessThan(1);
}

test('place un point par année et par emplacement @largeurs', async ({ page }) => {
  await ouvrir(page);
  await verifierAnnees(page, pointsCommuns(page), [2035, 2040, 2049]);
  await verifierAnnees(page, pointsDe(page, ACHAT), [2027, 2035]);
  await verifierAnnees(page, pointsDe(page, LOCATIF), [2027]);
  await expect(pointsDe(page, LOCATAIRE)).toHaveCount(0);
  const axe = await centres(pointsCommuns(page));
  expect(new Set(axe.map((p) => p.y)).size).toBe(1);
  const [zero] = await bords(figure(page).locator('text', { hasText: /^0$/ }));
  expect(Math.abs(axe[0]!.y - (zero!.top + zero!.bottom) / 2)).toBeLessThan(3);
  const trait = await figure(page).locator('.recharts-line-curve').evaluateAll((els) => els.map((e) => e.getAttribute('stroke')));
  expect(trait).toContain(await pointsDe(page, ACHAT).first().getAttribute('fill'));
});

test('cite à la souris tous les événements de l’année lue, sans déplacer la page @largeurs', async ({ page }) => {
  await ouvrir(page);
  await expect(lus(page).filter({ hasText: /\S/ })).toHaveCount(0);
  await figure(page).scrollIntoViewIfNeeded();
  const avant = await bords(page.locator('main *:not(svg *)'));
  const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
  await lire(page, 2035);
  await expect(legende(page, ACHAT).locator('[data-evenements]')).toHaveText('Revente\u202f: Résidence principale, Achat\u202f: Résidence suivante');
  await expect(legende(page, LOCATIF).locator('[data-evenements]')).toHaveText('');
  await expect(communs(page)).toHaveText('Déménagement');
  for (const [annee, texte] of [[2040, 'Début de la stagnation'], [2049, 'Fin de la stagnation'], [2050, '']] as const) {
    await lire(page, annee);
    await expect(communs(page)).toHaveText(texte);
  }
  for (const annee of [2027, 2035, 2049]) {
    await lire(page, annee);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(hauteur);
    const [apres] = await bords(figure(page));
    expect(avant).toContainEqual(apres);
  }
  await page.mouse.move(0, 0);
  await expect(lus(page).filter({ hasText: /\S/ })).toHaveCount(0);
});

test('annonce les événements lus avec le nom de leur scénario', async ({ page }) => {
  await ouvrir(page);
  await lire(page, 2035);
  const liste = graphique(page).getByRole('list', { name: 'Courbes affichées' });
  await expect(liste).toHaveAttribute('aria-live', 'polite');
  await expect(legende(page, ACHAT)).toHaveAttribute('aria-atomic', 'true');
  await expect(legende(page, ACHAT)).toMatchAriaSnapshot(`- listitem: /Acheter la résidence principale .*€ Revente.*Résidence principale, Achat.*Résidence suivante/`);
  await expect(graphique(page).getByRole('status')).toMatchAriaSnapshot(`- status: Déménagement`);
});

test('ajoute ou retire les points avec leur courbe, sans décalage pendant l’animation', async ({ page }) => {
  await ouvrir(page, [LOCATAIRE, ACHAT]);
  await expect(pointsDe(page, LOCATIF)).toHaveCount(0);
  await bouton(page, LOCATIF).click();
  await expect(pointsDe(page, LOCATIF)).toHaveCount(1);
  await bouton(page, LOCATIF).click();
  await expect(pointsDe(page, LOCATIF)).toHaveCount(0);
  await verifierAnnees(page, pointsCommuns(page), [2035, 2040, 2049]);
  await animationsFinies(page);
  await page.getByRole('radio', { name: '€ courants' }).evaluate((e: HTMLElement) => {
    const releves: number[] = [];
    const positions = new Set<number>();
    Object.assign(window, { releves, positions });
    const relever = () => {
      const courbe = document.querySelector<SVGPathElement>('main .recharts-line.courbe-Acheter-la-r-sidence-principale .recharts-line-curve');
      const nombres = (courbe?.getAttribute('d')?.match(/-?[\d.]+/g) ?? []).map(Number);
      const sommet = nombres.slice(2 + 7 * 6 + 4, 2 + 8 * 6);
      const points = [...document.querySelectorAll('main .point-evenement.courbe-Acheter-la-r-sidence-principale')].map((c) => [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))] as const);
      const point = points.sort((a, b) => a[0] - b[0])[1];
      releves.push(point && sommet.length === 2 ? Math.hypot(point[0] - sommet[0]!, point[1] - sommet[1]!) : Infinity);
      if (point) positions.add(point[1]);
      if (releves.length < 30) requestAnimationFrame(relever);
    };
    e.click();
    requestAnimationFrame(relever);
  });
  const lireReleves = () => page.evaluate(() => (window as unknown as { releves: number[] }).releves);
  await expect.poll(async () => (await lireReleves()).length).toBe(30);
  expect(Math.max(...(await lireReleves()))).toBeLessThan(0.5);
  expect(await page.evaluate(() => (window as unknown as { positions: Set<number> }).positions.size)).toBeGreaterThan(3);
});

test.describe('au doigt', () => {
  test.use({ hasTouch: true });

  test('cite les événements pendant l’appui', async ({ page }) => {
    await ouvrir(page);
    const { x, y } = await positionDeLAnnee(figure(page), 2035, FENETRE);
    const doigt = await page.context().newCDPSession(page);
    await doigt.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await expect(communs(page)).toHaveText('Déménagement');
    await expect(legende(page, ACHAT).locator('[data-evenements]')).toContainText('Revente\u202f: Résidence principale');
    await doigt.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(lus(page).filter({ hasText: /\S/ })).toHaveCount(0);
  });
});
