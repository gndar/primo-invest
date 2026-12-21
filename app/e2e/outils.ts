import type { Locator, Page } from '@playwright/test';

export const ecart = (valeurs: number[]) => Math.max(...valeurs) - Math.min(...valeurs);

export const bords = (l: Locator) =>
  l.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom })));

export const debordement = (page: Page) =>
  page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const dehors = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > vw + 0.5).map((e) => e.tagName);
    return { scroll: document.documentElement.scrollWidth - vw, dehors };
  });

export const textesSous12px = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('main *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length,
  );

export const proprietesAnimees = (page: Page) =>
  page.evaluate(() => document.getAnimations().flatMap((a) => Object.keys((a.effect as KeyframeEffect).getKeyframes()[1] ?? {})));
