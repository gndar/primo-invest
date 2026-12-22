import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { animationsFinies } from './outils';
import { GROS_MONTANTS, onglet, remplirParcours } from './remplir';

const GRADUATIONS_MAX = 5;
const ECART_MIN = 4;

const textes = (figure: Locator) =>
  figure.locator('svg').first().evaluate((svg) => {
    const cadre = svg.getBoundingClientRect();
    return [...svg.querySelectorAll('text')].map((t) => {
      const r = t.getBoundingClientRect();
      return { texte: t.textContent, gauche: r.left - cadre.left, droite: cadre.right - r.right, haut: r.top - cadre.top, bas: cadre.bottom - r.bottom, x: r.left, y: r.top, largeur: r.width, hauteur: r.height };
    });
  });

async function defauts(figure: Locator) {
  await expect(figure.locator('svg text').first()).toBeVisible();
  const lus = await textes(figure);
  const annees = lus.filter((t) => /^\d{4}$/.test(t.texte));
  const montants = lus.filter((t) => !annees.includes(t));
  expect(annees.length).toBeGreaterThan(1);
  expect(montants.length).toBeGreaterThan(1);
  const seTouchent = (ecart: number) => (a: (typeof lus)[number], b: (typeof lus)[number]) => a.x < b.x + b.largeur + ecart && b.x < a.x + a.largeur + ecart && a.y < b.y + b.hauteur && b.y < a.y + a.hauteur;
  const paires = (l: typeof lus, touche: ReturnType<typeof seTouchent>) => l.flatMap((a, i) => l.slice(i + 1).flatMap((b) => (touche(a, b) ? [`${a.texte} et ${b.texte}`] : [])));
  return {
    graduationsEnTrop: montants.length > GRADUATIONS_MAX ? montants.map((t) => t.texte) : [],
    coupes: lus.filter((t) => Math.min(t.gauche, t.droite, t.haut, t.bas) < 0).map((t) => t.texte),
    colles: [...paires(lus, seTouchent(0)), ...paires(annees, seTouchent(ECART_MIN))],
  };
}

const AUCUN = { graduationsEnTrop: [], coupes: [], colles: [] };

const verifier = (page: Page, figure: Locator, largeur: number, nom: string) =>
  test.step(`${nom} à ${largeur}px`, async () => {
    await page.setViewportSize({ width: largeur, height: 844 });
    await animationsFinies(page);
    await expect.soft(async () => expect(await defauts(figure)).toEqual(AUCUN)).toPass({ timeout: 2000 });
  });

for (const [cas, reponses] of [
  ['des montants courants', undefined],
  ['de gros montants', GROS_MONTANTS],
] as const) {
  test(`garde lisibles les axes des trois graphiques avec ${cas}`, async ({ page }) => {
    await remplirParcours(page, reponses);
    for (const nom of ['Synthèse', 'Retraite']) {
      await onglet(page, nom).click();
      for (const largeur of [320, 390]) await verifier(page, page.locator('main figure'), largeur, nom);
    }
    await onglet(page, 'Synthèse').click();
    await page.getByRole('button', { name: 'Détail\u202f: Acheter la résidence principale' }).click();
    for (const largeur of [320, 390]) await verifier(page, page.getByRole('dialog').locator('figure'), largeur, 'Détail');
  });
}

test('espace les années de la plus longue période possible', async ({ page }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  const menage = page.getByRole('region', { name: 'Ménage' });
  await menage.getByRole('textbox', { name: 'Âge moyen' }).fill('18');
  await menage.getByRole('button', { name: 'Paramètres avancés' }).click();
  await menage.getByRole('textbox', { name: 'Départ à la retraite' }).fill('70');
  await menage.getByRole('textbox', { name: 'Durée de la retraite' }).fill('40');
  await onglet(page, 'Synthèse').click();
  for (const largeur of [320, 390]) await verifier(page, page.locator('main figure'), largeur, 'Synthèse');
});
