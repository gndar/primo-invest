import { avecUnite } from '../format';
import type { Champ } from './champs';
import type { Valeur } from './saisie';

export type Controle = Pick<Champ, 'type' | 'bornes' | 'entier' | 'suffixe' | 'options'>;

export const valeurAffichee = (c: Pick<Champ, 'type' | 'options' | 'suffixe'>, v: Valeur): string => {
  if (v === null) return '';
  if (c.type === 'choix') return c.options.find((o) => o.value === v)?.label ?? String(v);
  return typeof v === 'number' ? avecUnite(v, c.suffixe) : v;
};

const normaliser = (texte: string) => texte.replace(/\s/g, '').replace('\u2212', '-');

function ecrituresPossibles(texte: string, { max }: Champ['bornes']): readonly string[] {
  const t = normaliser(texte);
  const seul = /^(-?[1-9]\d{0,2})[.,](\d{3})$/.exec(t);
  if (seul) {
    const milliers = `${seul[1]}${seul[2]}`;
    return Math.abs(Number(milliers)) <= max ? [milliers, `${seul[1]},${seul[2]?.replace(/0+$/, '') || '0'}`] : [];
  }
  const groupes = /^(-?[1-9]\d{0,2})(([.,])\d{3}(?:\3\d{3})*)(?:(?!\3)[.,](\d+))?$/.exec(t);
  if (!groupes) return [];
  const entier = `${groupes[1]}${groupes[2]?.replace(/[.,]/g, '')}`;
  return [groupes[4] ? `${entier},${groupes[4]}` : entier];
}

export function refus({ type, bornes, entier, suffixe, options }: Controle, v: number | string): string | null {
  if (type === 'texte') return typeof v === 'string' && v.trim() !== '' ? null : 'Texte attendu';
  if (type === 'choix') return options.some((o) => o.value === v) ? null : 'Choix inconnu';
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    const ecritures = ecrituresPossibles(String(v), bornes);
    return ecritures.length > 0 ? `Écrivez ${ecritures.join(' ou ')}` : 'Nombre attendu';
  }
  const unite = suffixe.split('/')[0] ?? '';
  if (v < bornes.min || v > bornes.max) return `Entre ${avecUnite(bornes.min, unite)} et ${avecUnite(bornes.max, unite)}`;
  return entier && !Number.isInteger(v) ? 'Nombre entier attendu' : null;
}

export function lireNombre(texte: string, { bornes }: Pick<Controle, 'bornes'>): Valeur {
  const t = normaliser(texte);
  if (t === '') return null;
  if (!/^-?(\d+[.,]?\d*|[.,]\d+)$/.test(t) || ecrituresPossibles(texte, bornes).length > 0) return texte;
  const n = Number(t.replace(',', '.')) + 0;
  return Number.isFinite(n) ? n : texte;
}
