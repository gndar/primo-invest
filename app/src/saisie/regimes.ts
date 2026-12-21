import { REGIMES_MEUBLES, type RegimeFiscal, type ResultatScenario } from '../moteur/simuler';

export type RegimeApplique = { readonly annee: number; readonly regime: RegimeFiscal };

export function regimesAppliques({ faits, trajectoire }: Extract<ResultatScenario, { faisable: true }>, bien: string): readonly RegimeApplique[] {
  const debut = faits.chronologie.find((e) => e.type === 'mettre-en-location' && e.bien === bien)?.annee;
  const retour = faits.chronologie.find((e) => e.type === 'demenager' && 'bien' in e && e.bien === bien)?.annee ?? Infinity;
  const choisi = faits.biens.find((b) => b.bien === bien)?.location?.regime;
  if (debut === undefined || !choisi) return [];
  const categorie = REGIMES_MEUBLES.includes(choisi) ? 'meublee' : 'nue';
  const changements: RegimeApplique[] = [];
  for (const { annee, location } of trajectoire) {
    const regime = location?.[categorie]?.regime;
    if (annee >= debut && annee < retour && regime && regime !== changements.at(-1)?.regime) changements.push({ annee, regime });
  }
  return changements;
}
