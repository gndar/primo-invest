import { motion } from '../tokens/tokens';

export type Duration = keyof typeof motion.duration;
export type Ease = keyof typeof motion.ease;
type Prop = 'translate' | 'opacity' | 'inlineSize';
type Frame = Partial<Record<Prop, string | number>>;
export type Reduced = 'fade' | 'none';

const REDUCE = '(prefers-reduced-motion: reduce)';
export const reducedMotion = () => window.matchMedia(REDUCE).matches;

export const bezier = (ease: Ease) => `cubic-bezier(${motion.ease[ease].join(', ')})`;
export const easeOut = (x: number) => {
  const [x1, y1, x2, y2] = motion.ease.out;
  const bx = (s: number) => 3 * x1 * s * (1 - s) ** 2 + 3 * x2 * s ** 2 * (1 - s) + s ** 3;
  const by = (s: number) => 3 * y1 * s * (1 - s) ** 2 + 3 * y2 * s ** 2 * (1 - s) + s ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (bx(mid) < x) lo = mid;
    else hi = mid;
  }
  return by((lo + hi) / 2);
};

const MOVEMENT: Partial<Record<Prop, string>> = { translate: '0 0' };
const SHORTER: Record<Duration, Duration> = { slow: 'base', base: 'fast', fast: 'fast' };

function still(frame: Frame): Frame {
  return Object.fromEntries(Object.entries(frame).filter(([k]) => !(k in MOVEMENT))) as Frame;
}

function plan(from: Frame, to: Frame, duration: Duration, reduced: Reduced) {
  if (!reducedMotion()) return { from, to, duration };
  if (reduced === 'none') return null;
  const f = still(from);
  const t = still(to);
  if (Object.keys(t).length > 0) return { from: f, to: t, duration: SHORTER[duration] };
  if (to.translate === '0 0') return { from: { opacity: 0 }, to: { opacity: 1 }, duration: SHORTER[duration] };
  return { from: { opacity: 1 }, to: { opacity: 0 }, duration: SHORTER[duration] };
}

type PlayOptions = { from: Frame; to: Frame; duration: Duration; ease: Ease; reduced: Reduced; pseudoElement?: '::backdrop' };

const kebab = (p: string) => p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function play(el: Element, { from, to, duration, ease, reduced, pseudoElement }: PlayOptions): Promise<void> {
  const p = plan(from, to, duration, reduced);
  const running = el.getAnimations({ subtree: !!pseudoElement }).filter((a) => {
    const e = a.effect as KeyframeEffect | null;
    return e?.target === el && (e.pseudoElement ?? null) === (pseudoElement ?? null);
  });
  let start = p?.from ?? {};
  if (running.length > 0 && p) {
    const cs = getComputedStyle(el, pseudoElement ?? null);
    start = Object.fromEntries(Object.keys(p.to).map((k) => [k, cs.getPropertyValue(kebab(k))])) as Frame;
  }
  running.forEach((a) => a.cancel());
  if (!p) return Promise.resolve();
  const a = el.animate([start, p.to], { duration: motion.duration[p.duration], easing: bezier(ease), ...(pseudoElement ? { pseudoElement } : {}) });
  return a.finished.then(
    () => undefined,
    () => undefined,
  );
}

export function immobiliserPendantLAppui(el: Element): () => void {
  let suspendues: readonly Animation[] = [];
  const reprendre = () =>
    requestAnimationFrame(() => {
      for (const a of suspendues) if (a.playState === 'paused') a.play();
      suspendues = [];
    });
  const suspendre = () => {
    const enCours = el.getAnimations().filter((a) => a.playState === 'running');
    for (const a of enCours) {
      const { currentTime } = a;
      a.pause();
      a.currentTime = currentTime;
    }
    suspendues = [...suspendues, ...enCours];
  };
  el.addEventListener('pointerdown', suspendre);
  window.addEventListener('pointerup', reprendre);
  window.addEventListener('pointercancel', reprendre);
  return () => {
    el.removeEventListener('pointerdown', suspendre);
    window.removeEventListener('pointerup', reprendre);
    window.removeEventListener('pointercancel', reprendre);
  };
}
