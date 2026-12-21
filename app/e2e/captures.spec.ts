import { expect, test } from './fixtures';
import { ouvrirOnglet, section } from './remplir';

test.skip(process.env.PRIMO_CAPTURES !== '1', 'captures comparées seulement dans le conteneur Linux (ADR 0012)');

for (const tab of ['Synthèse', 'Retraite', 'Saisie']) {
  test(`capture de l’onglet ${tab}`, async ({ page }) => {
    await ouvrirOnglet(page, tab);
    if (tab === 'Saisie') await section(page, 'Ménage').check();
    await expect(tab === 'Saisie' ? page.getByRole('region', { name: 'Ménage' }) : page.locator('svg.recharts-surface').first()).toBeVisible();
    await expect(page).toHaveScreenshot(`${tab}.png`, { fullPage: true });
  });
}

for (const [nom, titre] of [['Résidence', 'Logement actuel'], ['Locatifs', 'Studio']] as const) {
  test(`capture de la section ${nom} de la Saisie`, async ({ page }) => {
    await ouvrirOnglet(page, 'Saisie');
    await section(page, nom).check();
    await expect(page.getByRole('region', { name: titre })).toBeVisible();
    await expect(page).toHaveScreenshot(`Saisie ${nom}.png`, { fullPage: true });
  });
}
