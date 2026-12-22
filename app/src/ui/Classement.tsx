import { useLayoutEffect, useRef, type RefObject } from 'react';
import styles from './Grille.module.css';
import { Icon } from './Icon';
import { play } from './motion';

export type Part = { readonly libelle: string; readonly couleur: string };
export type LigneClassement = { readonly id: string; readonly nom: string; readonly total: number; readonly parts: readonly number[]; readonly deduction?: number };

export function Pastille({ couleur, trait = false }: { couleur: string; trait?: boolean }) {
  return <span className={trait ? styles.trait : styles.pastille} style={{ backgroundColor: couleur }} aria-hidden="true" />;
}

const positif = (v: number) => Math.max(0, v);

const etendue = (l: LigneClassement) => (l.deduction === undefined ? l.total : l.parts.reduce((s, p) => s + positif(p), 0));

const retranche = (l: LigneClassement) => (l.deduction ?? 0) + l.parts.reduce((s, p) => s + positif(-p), 0);

function largeurs(parts: readonly number[], total: number, max: number): number[] {
  const t = Math.max(0, total);
  let cumul = 0;
  return parts.map((p, i) => {
    const largeur = i === parts.length - 1 ? Math.max(0, t - cumul) : Math.max(0, Math.min(p, t - cumul));
    cumul += largeur;
    return (largeur / max) * 100;
  });
}

function Barre({ ligne, max, couleurs, couleurDeduction }: { ligne: LigneClassement; max: number; couleurs: readonly string[]; couleurDeduction: string | undefined }) {
  const { parts, total, deduction } = ligne;
  const tailles = deduction === undefined ? largeurs(parts, total, max) : parts.map((p) => (positif(p) / max) * 100);
  const retrait = deduction === undefined ? 0 : (Math.min(retranche(ligne), etendue(ligne)) / max) * 100;
  const barre = useRef<HTMLSpanElement>(null);
  const avant = useRef<readonly number[]>(tailles);
  useLayoutEffect(() => {
    tailles.forEach((l, i) => {
      const el = barre.current?.children[i];
      const depuis = avant.current[i] ?? l;
      if (el && Math.abs(depuis - l) > 0.05) void play(el, { from: { inlineSize: `${depuis}%` }, to: { inlineSize: `${l}%` }, duration: 'base', ease: 'out', reduced: 'none' });
    });
    avant.current = tailles;
  });
  return (
    <span ref={barre} className={styles.barre} data-barre="" aria-hidden="true">
      {tailles.map((l, i) => (
        <span key={i} style={{ inlineSize: `${l}%`, backgroundColor: couleurs[i] }} />
      ))}
      {deduction !== undefined && <span className={styles.deduction} style={{ inlineSize: `${retrait}%`, marginInlineStart: `${-retrait}%`, color: couleurDeduction }} />}
    </span>
  );
}

function useReclassement(liste: RefObject<HTMLOListElement | null>, ordre: string) {
  const hauts = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const el = liste.current;
    if (!el) return;
    const elements = [...el.querySelectorAll<HTMLElement>(':scope > li[data-id]')];
    for (const li of elements) {
      const avant = hauts.current.get(li.dataset.id ?? '');
      const dy = avant === undefined ? 0 : avant - li.offsetTop;
      if (dy) void play(li, { from: { translate: `0 ${dy}px` }, to: { translate: '0 0' }, duration: 'base', ease: 'out', reduced: 'none' });
    }
    hauts.current = new Map(elements.map((li) => [li.dataset.id ?? '', li.offsetTop]));
  }, [ordre, liste]);
}

export function Parts({ parts, valeurs, className = '' }: { parts: readonly Part[]; valeurs: readonly string[] | null; className?: string | undefined }) {
  return (
    <p className={`${styles.parts} ${className}`} data-parts="" aria-live="polite">
      {parts.map((p, i) => (
        <span key={p.libelle} className={styles.part}>
          <Pastille couleur={p.couleur} />
          <span>{p.libelle}</span>
          {valeurs && (
            <span className={styles.partValeur} data-montant="">
              {valeurs[i]}
            </span>
          )}
        </span>
      ))}
    </p>
  );
}

export function Classement({
  label,
  lignes,
  couleurs,
  couleurDeduction,
  selection,
  format,
  survol,
  onSurvol,
  onBasculer,
  onDetail,
}: {
  label: string;
  lignes: readonly LigneClassement[];
  couleurs: readonly string[];
  couleurDeduction?: string;
  selection: ReadonlyMap<string, string>;
  format: (v: number) => string;
  survol: string | null;
  onSurvol: (id: string | null) => void;
  onBasculer: (id: string) => void;
  onDetail: (id: string) => void;
}) {
  const liste = useRef<HTMLOListElement>(null);
  useReclassement(liste, lignes.map((l) => l.id).join());
  const max = Math.max(1, ...lignes.map(etendue));
  return (
    <ol ref={liste} className={styles.liste} aria-label={label} data-liste="" data-survol={survol ? '' : undefined}>
      {lignes.map((l, i) => {
        const c = selection.get(l.id);
        return (
          <li key={l.id} data-id={l.id} className={styles.element} data-eclaire={survol === l.id ? '' : undefined}>
            <button
              type="button"
              className={styles.ligne}
              aria-pressed={!!c}
              onClick={() => onBasculer(l.id)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onSurvol(l.id)}
              onPointerDown={(e) => e.pointerType !== 'mouse' && onSurvol(l.id)}
              onPointerUp={(e) => e.pointerType !== 'mouse' && onSurvol(null)}
              onPointerCancel={() => onSurvol(null)}
              onPointerLeave={() => onSurvol(null)}
            >
              <span className={styles.rang} data-rang="">
                {c && <span className={styles.repere} data-repere="" style={{ backgroundColor: c }} aria-hidden="true" />}
                {i + 1}
              </span>
              <span className={styles.nom} data-nom="">
                {l.nom}
              </span>
              <span className={styles.valeur} data-valeur={l.total}>
                {format(l.total)}
              </span>
              <Barre ligne={l} max={max} couleurs={couleurs} couleurDeduction={couleurDeduction} />
            </button>
            <button type="button" className={styles.detail} data-chevron="" aria-label={`Détail\u202f: ${l.nom}`} onClick={() => onDetail(l.id)}>
              <Icon name="chevron" size="label" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
