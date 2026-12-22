import { readFileSync } from 'node:fs';
import { createServer, request as requete, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { BrowserContext, Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { debordement, textesSous12px } from './outils';
import { commencer, onglet, remplirParcours, remplirSaisie, repondre, repondreAuxEcrans, saisir, section } from './remplir';

const CLE = 'primo-invest.saisie';

type Partage = { url?: string; title?: string };

const sansFeuille = (page: Page) => page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true }));

const intercepterCopie = (page: Page) =>
  page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t: string) => Promise.resolve(void Object.assign(window, { copie: t })) }, configurable: true }));

const ouvrirPartage = async (page: Page) => {
  await onglet(page, 'Saisie').click();
  await page.getByRole('button', { name: 'Partager' }).click();
};

const copierLien = async (page: Page) => {
  await ouvrirPartage(page);
  await page.getByRole('button', { name: 'Copier le lien' }).click();
  await expect(page.getByRole('dialog').getByRole('status')).toHaveText('Lien copié');
  return page.evaluate(() => (window as unknown as { copie: string }).copie);
};

const epargne = (page: Page) => page.getByRole('region', { name: 'Ménage' }).getByRole('textbox', { name: 'Épargne', exact: true });

const verifierEpargne = async (page: Page, valeur: string) => {
  await onglet(page, 'Saisie').click();
  await expect(epargne(page)).toHaveValue(valeur);
};

const modifierEpargne = async (page: Page, valeur: string) => {
  await onglet(page, 'Saisie').click();
  await epargne(page).fill(valeur);
};

const nouvelAppareil = async (context: BrowserContext) => {
  const autre = await context.browser()!.newContext();
  return { page: await autre.newPage(), fermer: () => autre.close() };
};

const titre = (page: Page) => page.getByRole('heading', { level: 1 });

test.beforeEach(async ({ page }) => {
  await sansFeuille(page);
  await intercepterCopie(page);
});

test('retrouve la saisie complète à l’ouverture suivante', async ({ page }) => {
  await remplirSaisie(page);
  await onglet(page, 'Synthèse').click();
  const resultats = await page.locator('[data-valeur]').allTextContents();
  await page.reload();
  await expect(titre(page)).toHaveText('Synthèse');
  await expect(page.locator('[data-valeur]')).toHaveText(resultats);
  await onglet(page, 'Saisie').click();
  await section(page, 'Locatifs').check();
  await expect(page.getByRole('textbox', { name: 'Nom' })).toHaveValue('Studio');
});

test('conserve une saisie incomplète et reprend le parcours où il s’est arrêté', async ({ page }) => {
  await commencer(page);
  await repondre(page, 1, ['Une personne', '41']);
  await page.reload();
  await expect(page.getByText(/^Il manque.*Revenu avant impôt/)).toBeVisible();
  await page.getByRole('button', { name: 'Compléter ma saisie' }).click();
  await expect(page.getByText('2/9')).toBeVisible();
});

test('partage un lien qui redonne les mêmes résultats sur un autre appareil', async ({ page, context }) => {
  await remplirSaisie(page);
  await onglet(page, 'Synthèse').click();
  const resultats = await page.locator('[data-valeur]').allTextContents();
  const lien = await copierLien(page);
  const { page: autre, fermer } = await nouvelAppareil(context);
  await autre.clock.install({ time: new Date('2027-01-15T09:00:00+01:00') });
  await autre.goto(lien);
  await expect(titre(autre)).toHaveText('Synthèse');
  await expect(autre.locator('[data-valeur]')).toHaveText(resultats);
  expect(new URL(autre.url()).hash).toBe('');
  await autre.reload();
  await expect(autre.locator('[data-valeur]')).toHaveText(resultats);
  await fermer();
});

test('partage par la feuille de partage quand elle existe', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'share', { value: (d: object) => Promise.resolve(void Object.assign(window, { partage: d })), configurable: true }));
  await remplirParcours(page);
  await ouvrirPartage(page);
  await page.getByRole('button', { name: 'Partager le lien' }).click();
  const partage = await page.evaluate(() => (window as unknown as { partage: Partage }).partage);
  expect(partage.title).toBe('Primo Invest');
  expect(partage.url).toMatch(/^http:\/\/localhost:\d+\/#simulation=[\w-]+$/);
  await expect(page.getByRole('status')).toHaveText('');
});

test('montre le lien quand la copie est refusée', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('refus')) }, configurable: true }));
  await remplirParcours(page);
  await ouvrirPartage(page);
  await page.getByRole('button', { name: 'Copier le lien' }).click();
  await expect(page.getByRole('alert')).toHaveText('Copie impossible. Copiez le lien à la main.');
  await expect(page.getByRole('textbox', { name: 'Lien de partage' })).toHaveValue(/#simulation=/);
});

test('demande l’accord avant de remplacer la saisie de l’appareil, application déjà ouverte', async ({ page }) => {
  await remplirParcours(page);
  await modifierEpargne(page, '70000');
  const lien = await copierLien(page);
  await page.keyboard.press('Escape');
  await modifierEpargne(page, '80000');
  const suivre = () => page.evaluate((l) => void (location.href = l), lien);

  await suivre();
  await expect(titre(page)).toHaveText('Remplacer votre saisie\u202f?');
  expect(await debordement(page)).toEqual({ scroll: 0, dehors: [] });
  expect(await textesSous12px(page)).toBe(0);
  await page.reload();
  await page.getByRole('button', { name: 'Garder ma saisie' }).click();
  expect(new URL(page.url()).hash).toBe('');
  await verifierEpargne(page, '80\u202f000');

  await suivre();
  await page.getByRole('button', { name: 'Remplacer ma saisie' }).click();
  await expect(titre(page)).toHaveText('Synthèse');
  await verifierEpargne(page, '70\u202f000');
  await page.reload();
  await verifierEpargne(page, '70\u202f000');

  await suivre();
  await expect.poll(() => new URL(page.url()).hash).toBe('');
  await expect(page.getByRole('button', { name: 'Garder ma saisie' })).toHaveCount(0);
});

test('garde le profil choisi pour « Rétablir » après un rechargement et dans un lien partagé', async ({ page, context }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await section(page, 'Marché').check();
  await page.getByRole('radio', { name: 'Favorable' }).check();
  await page.getByRole('textbox', { name: 'Rendement de la bourse' }).fill('4');
  await page.getByRole('textbox', { name: 'Inflation' }).fill('2,5');
  await page.reload();
  const lien = await copierLien(page);
  await page.keyboard.press('Escape');
  const { page: autre, fermer } = await nouvelAppareil(context);
  await autre.goto(lien);
  for (const p of [page, autre]) {
    await onglet(p, 'Saisie').click();
    await section(p, 'Marché').check();
    await expect(p.getByRole('radio', { name: 'Favorable' })).not.toBeChecked();
    await p.getByRole('button', { name: 'Rétablir les valeurs du profil' }).click();
    await expect(p.getByRole('radio', { name: 'Favorable' })).toBeChecked();
    await expect(p.getByRole('textbox', { name: 'Rendement de la bourse' })).toHaveValue('7');
    await expect(p.getByRole('textbox', { name: 'Inflation' })).toHaveValue('1,5');
  }
  await fermer();
});

test('refuse un lien abîmé sans toucher à la saisie', async ({ page }) => {
  await remplirParcours(page);
  const lien = await copierLien(page);
  await page.goto('/');
  for (const [mauvais, raison] of [
    [lien.slice(0, -10), 'Lien incomplet ou abîmé'],
    ['/#inconnu', 'Lien incomplet ou abîmé'],
  ] as const) {
    await page.evaluate((l) => void (location.href = l), mauvais);
    await expect(titre(page)).toHaveText('Lien refusé');
    await expect(page.getByRole('alert')).toHaveText(`${raison}.`);
    await page.getByRole('button', { name: 'Continuer' }).click();
    await verifierEpargne(page, '60\u202f000');
  }
});

test('refuse une saisie conservée illisible et ne l’efface que sur demande', async ({ page }) => {
  const futur = '{"version":6,"saisie":{}}';
  const stocke = () => page.evaluate((c) => localStorage.getItem(c), CLE);
  await page.goto('/');
  await page.evaluate(([c, v]) => localStorage.setItem(c!, v!), [CLE, futur]);
  await page.reload();
  await expect(titre(page)).toHaveText('Saisie conservée illisible');
  await expect(page.getByRole('alert')).toHaveText('Version 6 inconnue, cette application lit la version 5.');
  expect(await stocke()).toBe(futur);
  await page.getByRole('button', { name: 'Effacer et recommencer' }).click();
  await expect(titre(page)).toHaveText('Bienvenue');
  expect(await stocke()).toBeNull();
});

test('recommence à vide quand la saisie devient illisible application ouverte', async ({ page }) => {
  await remplirParcours(page);
  await page.evaluate((c) => {
    localStorage.setItem(c, 'abîmé');
    window.dispatchEvent(new StorageEvent('storage', { key: c }));
  }, CLE);
  await expect(titre(page)).toHaveText('Saisie conservée illisible');
  await page.getByRole('button', { name: 'Effacer et recommencer' }).click();
  await expect(titre(page)).toHaveText('Bienvenue');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByRole('button', { name: 'Deux personnes' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Quitter le parcours' }).click();
  await expect(page.locator('[data-valeur]')).toHaveCount(0);
});

test('signale que la saisie a été effacée dans une autre fenêtre, jusqu’à la prochaine modification', async ({ page, context }) => {
  await remplirParcours(page);
  const autre = await context.newPage();
  await autre.goto('/');
  await autre.evaluate(() => localStorage.clear());
  await expect(page.getByRole('alert')).toHaveText('Votre saisie n’est pas conservée sur cet appareil\u202f: elle a été effacée dans une autre fenêtre.');
  await expect(page.locator('[data-valeur]').first()).toBeVisible();
  await modifierEpargne(page, '70000');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('partage une hypothèse invalide sans la remplacer', async ({ page, context }) => {
  await remplirParcours(page);
  await onglet(page, 'Saisie').click();
  await section(page, 'Marché').check();
  await page.getByRole('textbox', { name: 'Inflation' }).fill('');
  const lien = await copierLien(page);
  const { page: autre, fermer } = await nouvelAppareil(context);
  await autre.goto(lien);
  await expect(autre.getByText('Il manque\u202f: Inflation.')).toBeVisible();
  await expect(autre.locator('[data-valeur]')).toHaveCount(0);
  await fermer();
});

test('garde une saisie illisible tant que le remplacement par un lien n’est pas accepté', async ({ page }) => {
  const lien = readFileSync(new URL('../test/fixtures/partage/v1.txt', import.meta.url), 'utf8').trim();
  const stocke = () => page.evaluate((c) => localStorage.getItem(c), CLE);
  await page.goto('/');
  await page.evaluate((c) => localStorage.setItem(c, 'abîmé'), CLE);
  await page.goto('about:blank');
  await page.goto(`/${lien}`);
  await expect(page.getByText(/que cette version ne sait pas lire/)).toBeVisible();
  await page.getByRole('button', { name: 'Garder ma saisie' }).click();
  await expect(titre(page)).toHaveText('Saisie conservée illisible');
  expect(await stocke()).toBe('abîmé');
  await page.goto(`/${lien}`);
  await page.getByRole('button', { name: 'Remplacer ma saisie' }).click();
  await expect(page.getByRole('list', { name: 'À corriger' })).toContainText('Personnes');
  expect(await stocke()).toContain('"version":5');
});

test('signale que la saisie n’est pas conservée', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('plein', 'QuotaExceededError');
    };
  });
  await remplirParcours(page);
  await expect(page.getByRole('alert')).toHaveText('Votre saisie n’est pas conservée sur cet appareil\u202f: espace de stockage plein.');
  await expect(page.locator('[data-valeur]').first()).toBeVisible();
});

test('signale un stockage interdit dès l’ouverture', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('interdit', 'SecurityError');
      },
    }),
  );
  await page.goto('/');
  await expect(page.getByRole('alert')).toHaveText('Votre saisie n’est pas conservée sur cet appareil\u202f: stockage indisponible dans ce navigateur.');
  await expect(titre(page)).toHaveText('Bienvenue');
});

test('suit la saisie changée dans une autre fenêtre', async ({ page, context }) => {
  await remplirParcours(page);
  const autre = await context.newPage();
  await autre.goto('/');
  await modifierEpargne(autre, '90000');
  await verifierEpargne(page, '90\u202f000');
});

test('quitte la page de bienvenue quand une autre fenêtre enregistre une réponse', async ({ page, context }) => {
  await page.goto('/');
  await expect(titre(page)).toHaveText('Bienvenue');
  const autre = await context.newPage();
  await commencer(autre);
  await saisir(autre, ['Une personne']);
  await expect(page.getByText('1/9')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Une personne' })).toHaveAttribute('aria-pressed', 'true');
});

test('ne revient pas à la page de bienvenue quand une autre fenêtre vide la saisie pendant le parcours', async ({ page, context }) => {
  await page.goto('/');
  const autre = await context.newPage();
  await autre.goto('/');
  await autre.getByRole('button', { name: 'Quitter le parcours' }).click();
  const age = autre.getByRole('region', { name: 'Ménage' }).getByRole('textbox', { name: /^Âge/ });
  await age.fill('41');
  await expect(page.getByText('1/9')).toBeVisible();
  await expect(page.getByRole('textbox')).toHaveValue('41');
  await age.fill('');
  await expect(page.getByRole('textbox')).toHaveValue('');
  await expect(titre(page)).toHaveText(/^Vous/);
  await page.getByRole('button', { name: 'Une personne' }).click();
  await expect(page.getByText('1/9')).toBeVisible();
});

test('ouvre un lien sans demander d’accord quand la saisie conservée a été vidée', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Quitter le parcours' }).click();
  const age = page.getByRole('region', { name: 'Ménage' }).getByRole('textbox', { name: /^Âge/ });
  await age.fill('41');
  await age.fill('');
  expect(await page.evaluate((c) => localStorage.getItem(c), CLE)).not.toBeNull();
  await page.goto('about:blank');
  await page.goto(`/${readFileSync(new URL('../test/fixtures/partage/v4.txt', import.meta.url), 'utf8').trim()}`);
  await expect(titre(page)).toHaveText('Synthèse');
  await expect(page.getByRole('list', { name: 'À corriger' })).toContainText('Personnes');
});

test('ouvre un lien hors connexion', async ({ page, context }) => {
  await remplirParcours(page);
  await modifierEpargne(page, '70000');
  const lien = await copierLien(page);
  await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state);
  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  await page.evaluate(() => localStorage.clear());
  await context.setOffline(true);
  const horsLigne = await context.newPage();
  await horsLigne.goto(lien);
  await expect(titre(horsLigne)).toHaveText('Synthèse');
  await verifierEpargne(horsLigne, '70\u202f000');
});

test('ne transmet la saisie dans aucune requête', async ({ page, context, baseURL }) => {
  const recues: { url: string; entetes: IncomingHttpHeaders; corps: string }[] = [];
  const serveur = createServer((req, res) => {
    const morceaux: Buffer[] = [];
    req.on('data', (m: Buffer) => morceaux.push(m));
    req.on('end', () => {
      recues.push({ url: req.url ?? '', entetes: req.headers, corps: Buffer.concat(morceaux).toString('latin1') });
      requete(new URL(req.url ?? '/', baseURL), { hostname: '127.0.0.1', headers: { ...req.headers, host: new URL(baseURL!).host } }, (r) => {
        res.writeHead(r.statusCode ?? 500, r.headers);
        r.pipe(res);
      }).end();
    });
  });
  await new Promise<void>((pret) => serveur.listen(0, 'localhost', pret));
  const origine = `http://localhost:${(serveur.address() as AddressInfo).port}`;
  const ailleurs: string[] = [];
  context.on('request', (r) => {
    if (new URL(r.url()).origin !== origine) ailleurs.push(r.url());
  });
  page.on('websocket', (w) => ailleurs.push(w.url()));

  await commencer(page, origine);
  await repondreAuxEcrans(page, [['Une personne', '43'], ['4321'], ['30%'], ['612345', '12345'], ['2109'], ['Lyon', '57'], ['Non'], ['Non'], ['1987']]);
  await expect(page.locator('svg.recharts-surface').first()).toBeVisible();
  const lien = await copierLien(page);
  await page.evaluate(async () => (await navigator.serviceWorker.ready).active?.state);
  await page.reload();
  await page.evaluate(() => localStorage.clear());
  const recu = await context.newPage();
  await recu.goto(lien);
  await verifierEpargne(recu, '612\u202f345');

  const transmis = JSON.stringify(recues);
  expect(recues.filter((r) => r.url === '/').length).toBeGreaterThanOrEqual(2);
  expect(recues.map((r) => r.corps).join('')).toBe('');
  for (const secret of ['simulation=', new URL(lien).hash.slice(12, 60), '612345', 'Lyon']) expect(transmis, secret).not.toContain(secret);
  expect(ailleurs).toEqual([]);
  await context.close();
  serveur.close();
});
