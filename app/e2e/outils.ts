import type { Locator, Page } from '@playwright/test';
import { chart } from '../src/tokens/tokens';

export const ecart = (valeurs: number[]) => Math.max(...valeurs) - Math.min(...valeurs);

export const bords = (l: Locator) =>
  l.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom })));

export const debordement = (page: Page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const dehors = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > vw + 0.5).map((e) => e.tagName);
    return { scroll: document.documentElement.scrollWidth - vw, dehors };
  });

export const nombreDeLignes = (l: Locator) =>
  l.evaluate((e) => {
    const texte = document.createRange();
    texte.selectNodeContents(e);
    return new Set([...texte.getClientRects()].map((r) => Math.round(r.top))).size;
  });

export const textesHorsColonne = (page: Page) =>
  page.evaluate(() => {
    const lignes = (n: Node) => {
      const texte = document.createRange();
      texte.selectNodeContents(n);
      return new Set([...texte.getClientRects()].map((r) => Math.round(r.top))).size;
    };
    return [...document.querySelectorAll('body *')]
      .filter((e) => getComputedStyle(e).display.endsWith('grid'))
      .flatMap((e) => [...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim() && lignes(n) > 1).map((n) => n.textContent));
  });

export const textesSous12px = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('main *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length,
  );

export const proprietesAnimees = (page: Page) =>
  page.evaluate(() => document.getAnimations().flatMap((a) => Object.keys((a.effect as KeyframeEffect).getKeyframes()[1] ?? {})));

export const animationsFinies = (page: Page) => page.waitForFunction(() => document.getAnimations().length === 0);

const viser = async (page: Page, figure: Locator, decalage: (hauteur: number) => number) => {
  await figure.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await figure.boundingBox())!;
  await page.mouse.move(x + width / 2, y + decalage(height));
};

export async function positionDeLAnnee(figure: Locator, annee: number, { debut, fin }: { debut: number; fin: number }) {
  await figure.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await figure.boundingBox())!;
  const [gauche, droite] = [x + chart.axisWidth, x + width - chart.marginRight];
  return { x: gauche + ((annee - debut) / (fin - debut)) * (droite - gauche), y: y + height / 2 };
}

export const survolerLeGraphique = (page: Page, figure: Locator) => viser(page, figure, (hauteur) => hauteur / 2);
export const quitterLeGraphique = (page: Page, figure: Locator) => viser(page, figure, () => -40);

export const contrastesInsuffisants = (page: Page, racine: string, minimum = 4.5) =>
  page.evaluate(
    ({ racine: selecteur, minimum: seuil }) => {
      type Rvb = readonly [number, number, number];
      const lire = (c: string) => {
        const [r = 0, v = 0, b = 0, alpha = 1] = (c.match(/[\d.]+/g) ?? []).map(Number);
        return { rvb: [r, v, b] as Rvb, alpha };
      };
      const opacite = (e: Element | null): number => (e ? Number(getComputedStyle(e).opacity) * opacite(e.parentElement) : 1);
      const poser = (dessus: Rvb, alpha: number, dessous: Rvb) => dessus.map((x, i) => x * alpha + dessous[i]! * (1 - alpha)) as unknown as Rvb;
      const luminance = (rvb: Rvb) => {
        const [r, v, b] = rvb.map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)) as unknown as Rvb;
        return 0.2126 * r + 0.7152 * v + 0.0722 * b;
      };
      const champ = (e: Element) => (e instanceof HTMLInputElement && e.type === 'text' ? e : null);
      const lu = (e: Element) => {
        const saisi = champ(e);
        if (saisi) return saisi.value || saisi.placeholder;
        return [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) ? e.textContent.trim() : '';
      };
      const textes = [...document.querySelectorAll(`${selecteur} *`)].filter((e) => {
        const { width, height } = e.getBoundingClientRect();
        return width > 1 && height > 1 && getComputedStyle(e).visibility === 'visible' && opacite(e) > 0 && lu(e) !== '';
      });
      if (textes.length === 0) throw new Error(`aucun texte dans ${selecteur}`);
      return textes.flatMap((e) => {
        e.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = e.getBoundingClientRect();
        const pile = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const rang = pile.indexOf(e instanceof SVGElement ? (e.closest('figure') ?? e) : e);
        if (rang < 0) return [`${lu(e)}\u202f: introuvable à l’écran`];
        const fond = pile
          .slice(rang)
          .reverse()
          .reduce<Rvb>((dessous, x) => {
            const { rvb, alpha } = lire(getComputedStyle(x).backgroundColor);
            return poser(rvb, alpha * opacite(x), dessous);
          }, [0, 0, 0]);
        const style = getComputedStyle(e, champ(e)?.value === '' ? '::placeholder' : null);
        const encre = lire(e instanceof SVGElement ? style.fill : style.color);
        const [clair, sombre] = [luminance(poser(encre.rvb, encre.alpha * opacite(e), fond)), luminance(fond)].sort((a, b) => b - a) as [number, number];
        const contraste = (clair + 0.05) / (sombre + 0.05);
        return contraste < seuil ? [`${lu(e)}\u202f: ${contraste.toFixed(2)}`] : [];
      });
    },
    { racine, minimum },
  );
