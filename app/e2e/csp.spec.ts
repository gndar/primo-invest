import { expect, test } from './fixtures';

type Violation = { directive: string; uri: string };

const suivreViolations = () => {
  const w = window as unknown as { violations: Violation[] };
  w.violations = [];
  document.addEventListener('securitypolicyviolation', (e) => w.violations.push({ directive: e.effectiveDirective, uri: e.blockedURI }));
};
const violations = () => (window as unknown as { violations: Violation[] }).violations;

test('déclare la politique avant tout autre élément du head', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toMatch(/<head>\s*<meta http-equiv="Content-Security-Policy"/);
});

for (const balise of ['</head>', '</body>']) {
  test(`n’exécute pas un script en ligne ajouté avant ${balise}`, async ({ page, consoleErrors }) => {
    await page.addInitScript(suivreViolations);
    await page.route('/', async (route) => {
      const response = await route.fetch();
      const html = await response.text();
      expect(html).toContain(balise);
      await route.fulfill({ response, body: html.replace(balise, `<script>window.intrus = true;</script>${balise}`) });
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => 'intrus' in window)).toBe(false);
    expect(await page.evaluate(violations)).toEqual([{ directive: 'script-src-elem', uri: 'inline' }]);
    expect(consoleErrors.splice(0)).toHaveLength(1);
  });
}

test('n’envoie aucune requête vers un autre site', async ({ page, consoleErrors }) => {
  const sorties: string[] = [];
  await page.route('https://exemple.invalid/**', async (route) => {
    sorties.push(route.request().url());
    await route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.addInitScript(suivreViolations);
  await page.goto('/');
  await page.evaluate(async () => {
    await fetch('https://exemple.invalid/fetch').catch(() => undefined);
    navigator.sendBeacon('https://exemple.invalid/balise', 'x');
    new Image().src = 'https://exemple.invalid/image';
    const script = document.createElement('script');
    script.src = 'https://exemple.invalid/script.js';
    document.head.append(script);
    const formulaire = document.createElement('form');
    formulaire.action = 'https://exemple.invalid/formulaire';
    document.body.append(formulaire);
    formulaire.submit();
  });
  await expect
    .poll(async () => (await page.evaluate(violations)).map((v) => v.directive).sort())
    .toEqual(['connect-src', 'connect-src', 'form-action', 'img-src', 'script-src-elem']);
  expect(sorties).toEqual([]);
  consoleErrors.length = 0;
});
