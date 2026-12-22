import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BAREME, champsDe } from '../src/saisie/champs';
import { DUREE_BAIL, DUREE_MOBILIER, REFERENCES } from '../src/saisie/references';
import { ajouterLocatif, SAISIE_VIDE } from '../src/saisie/saisie';
import { RECETTES_CFE, VILLES } from '../src/saisie/villes';
import { SAISIE_ESSENTIELLE } from './exemples';

const lignes = (note: string, titre: string): readonly (readonly string[])[] => {
  const texte = readFileSync(new URL(`../../docs/research/${note}.md`, import.meta.url), 'utf8');
  const section = texte.split(/^#+ /m).find((s) => s.startsWith(titre));
  if (section === undefined) throw new Error(`section absente\u202f: ${note}, ${titre}`);
  return section
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.replaceAll('**', '').trim()));
};

const nombres = (cellule = '') => [...cellule.replace(/(?<=\d) (?=\d{3})/g, '').matchAll(/\d+(?:,\d+)?/g)].map(([n]) => Number(n.replace(',', '.')));

const ligne = (note: string, titre: string, nom: string) => {
  const trouvees = lignes(note, titre).filter(([premiere]) => premiere === nom);
  if (trouvees.length !== 1) throw new Error(`${trouvees.length} lignes « ${nom} »\u202f: ${note}, ${titre}`);
  return trouvees[0] ?? [];
};

const nomDansLaNote = (ville: string) => (ville === 'Moyenne nationale' ? 'France, médiane' : ville);

describe('sources des valeurs proposées', () => {
  it.each<[string, readonly number[]]>([
    ['Taux nominal du prêt sur 25 ans, hors assurance', [REFERENCES.tauxPret]],
    ['Durée du prêt', [REFERENCES.dureePret]],
    ['Assurance emprunteur', [REFERENCES.assuranceEmprunteur]],
    ['Frais de garantie', [REFERENCES.garantieFixe, REFERENCES.garantieTaux * 100]],
    ['Émoluments de formalités et débours', [REFERENCES.formalites]],
    ['Charges de copropriété', [REFERENCES.coproprieteM2]],
    ['Charges locatives payées par un locataire', [REFERENCES.chargesLocataireM2]],
    ['Entretien courant, propriétaire occupant', [REFERENCES.entretienM2]],
    ['Entretien courant, bailleur', [REFERENCES.entretienBailleurM2]],
    ['Assurance habitation, propriétaire occupant d\'un appartement', [REFERENCES.assuranceProprietaire]],
    ['Assurance habitation, locataire d\'un appartement', [REFERENCES.assuranceLocataire]],
    ['Assurance propriétaire non occupant', [REFERENCES.assuranceBailleur]],
    ['Frais de relocation du bailleur', [REFERENCES.relocationM2]],
    ['Part du terrain dans le prix', [REFERENCES.terrain]],
    ['Âge de départ à la retraite', [REFERENCES.departALaRetraite]],
    ['Durée de la retraite', [REFERENCES.dureeRetraite]],
  ])('retrouve « %s » dans valeurs-proposees.md', (nom, attendu) => {
    expect(nombres(ligne('valeurs-proposees', 'A. Valeurs retenues', nom)[1])).toEqual(attendu);
  });

  it('retrouve la durée du bail et celle du mobilier dans hypotheses-marche.md', () => {
    const avancee = (nom: string) => nombres(ligne('hypotheses-marche', 'B.4', nom)[1]);
    expect(avancee('Durée d\'un bail (rotation des locataires)')).toEqual([DUREE_BAIL]);
    expect(avancee('Mobilier d\'un meublé')).toContain(DUREE_MOBILIER);
  });

  it.each(Object.entries(VILLES))('retrouve les valeurs de %s dans les notes', (nom, ville) => {
    const [, , , prix, , , loyer, taxe, , ordures] = ligne('villes-types', 'C.1', nom);
    expect([prix, loyer, taxe, ordures].flatMap(nombres)).toEqual([ville.prixM2, ville.loyerM2, ville.taxeM2, ville.orduresM2]);
    expect(ligne('valeurs-proposees', 'B.12', nomDansLaNote(nom)).slice(2).flatMap(nombres)).toEqual(ville.cfe);
  });

  it('retrouve les tranches de recettes de la cotisation foncière', () => {
    expect(new Set(ligne('valeurs-proposees', 'B.12', 'Ville').slice(2).flatMap(nombres))).toEqual(new Set(RECETTES_CFE));
  });

  it('documente chaque champ qui propose une valeur, et rien d’autre', () => {
    const s = ajouterLocatif({ ...SAISIE_ESSENTIELLE, depart: { ...SAISIE_VIDE.depart, prevu: 'oui' }, logementPlusGrand: { ...SAISIE_VIDE.logementPlusGrand, prevu: 'oui' } }, { ville: 'Moyenne nationale', surface: 30 });
    const documentes = lignes('valeurs-proposees', 'A.1').slice(2).map(([champ]) => champ?.replaceAll('\'', '’'));
    expect(new Set(documentes)).toEqual(new Set(champsDe(s).filter((c) => c.deduit).map((c) => c.libelle)));
    expect(BAREME.anneesExonerationPea.valeur).toBe(nombres(ligne('valeurs-proposees', 'A.1', 'Placement boursier')[1])[0]);
  });
});
