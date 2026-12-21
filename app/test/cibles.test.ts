import { describe, expect, it } from 'vitest';
import { champsDe } from '../src/saisie/champs';
import type { Saisie, Valeur } from '../src/saisie/saisie';
import { calculer } from '../src/saisie/simulation';
import { nonProposes } from '../src/synthese/donnees';
import { SAISIE_COMPLETE, SAISIE_ESSENTIELLE } from './exemples';

const ecrire = (s: Saisie, valeurs: Readonly<Record<string, Valeur>>) =>
  Object.entries(valeurs).reduce((x, [id, v]) => {
    const champ = champsDe(x).find((c) => c.id === id);
    if (!champ) throw new Error(id);
    return champ.ecrire(x, v);
  }, s);

const groupes = (s: Saisie) => {
  const c = calculer(s, 2027);
  if ('erreurs' in c) throw new Error(JSON.stringify(c.erreurs));
  return nonProposes(c.simulation);
};

describe('champ à remplir pour qu’un scénario soit proposé', () => {
  it.each([
    ['Aucun déménagement saisi', SAISIE_ESSENTIELLE, 'suivante.ville'],
    ['Retraite trop proche pour un achat différé', ecrire(SAISIE_ESSENTIELLE, { 'menage.age': 58 }), 'menage.depart'],
    ['Achat de la résidence principale après le déménagement', ecrire(SAISIE_COMPLETE, { 'residence.attente': 9 }), 'residence.attente'],
    ['Loyers au-delà du plafond du micro-foncier', ecrire(SAISIE_COMPLETE, { 'locatifs.0.loyer': 1310, 'locatifs.0.regime': 'micro-foncier' }), 'locatifs.0.regime'],
    ['Achat différé possible seulement en location nue', ecrire(SAISIE_COMPLETE, { 'locatifs.0.regime': 'lmnp-reel' }), 'locatifs.0.regime'],
  ])('%s', (raison, saisie, attendu) => {
    const cible = groupes(saisie).find((g) => g.raison === raison)?.cible;
    expect(cible?.champ).toBe(attendu);
    expect(champsDe(saisie).find((c) => c.id === attendu)?.onglet).toBe(cible?.onglet);
  });

  it('demande d’ajouter un bien quand aucun bien locatif n’est saisi', () => {
    expect(groupes(SAISIE_ESSENTIELLE).find((g) => g.raison === 'Aucun bien locatif saisi')).toEqual({
      raison: 'Aucun bien locatif saisi',
      cible: { onglet: 'locatifs', champ: 'locatifs.ajout' },
      noms: ['Locataire + bien locatif', 'Investir avant d’habiter', 'Résidence principale puis locatif'],
    });
  });
});
