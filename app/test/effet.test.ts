import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TAUX_KRACH } from '../src/moteur/simuler';
import { champsDe, champsLogementAAcquerir, champsMenage, REGIMES, type Champ } from '../src/saisie/champs';
import { champsMarcheDe, marcheAffiche, type ChampMarche } from '../src/saisie/champsMarche';
import { lire, serialiser } from '../src/persistance/format';
import { retablir } from '../src/saisie/propositions';
import { ajouterLocatif, biensLocatifs, PROJETS, SAISIE_VIDE, type Locatif, type Projet, type Saisie, type Valeur } from '../src/saisie/saisie';
import { calculer } from '../src/saisie/simulation';
import { verifier } from '../src/saisie/verifier';
import { avancesModifies, changerProfil, estRetablissable, marcheDuProfil, profilDe, retablirMarche } from '../src/saisie/marche';
import { nonProposes } from '../src/synthese/donnees';
import { SAISIE_COMPLETE, SAISIE_ESSENTIELLE } from './exemples';

const ANNEE = 2027;

const resultats = (s: Saisie): string | null => {
  const calcul = calculer(s, ANNEE);
  if ('erreurs' in calcul) return null;
  const groupes = calcul.simulations.map(({ groupe, resultat, nonProposes }) => [
    groupe,
    resultat.scenarios.map((r) => (r.faisable ? { ...r, faits: { ...r.faits, chronologie: r.faits.chronologie.map((e) => [e.type, e.annee]) } } : r)),
    nonProposes,
  ]);
  return JSON.stringify(groupes);
};

const { valeurs } = SAISIE_VIDE.marche;

const identifiants = (s: Saisie): readonly string[] => [
  ...(['menage', 'logementAAcquerir', ...PROJETS] as const).flatMap((g) => Object.keys(s[g]).map((c) => `${g}.${c}`)),
  ...biensLocatifs(s).flatMap((l, i) => Object.keys(l).map((c) => `locatifs.${i}.${c}`)),
  ...[...Object.keys(valeurs), ...Object.keys(SAISIE_VIDE.marche).filter((c) => !['profil', 'valeurs', 'evenementsMarche'].includes(c))].map((c) => `marche.${c}`),
];

const poser = (s: Saisie, id: string, v: Valeur): Saisie => {
  const copie = structuredClone(s) as unknown as Record<string, never>;
  const chemin = id.split('.');
  const cle = chemin.pop()!;
  const parent = chemin.reduce<Record<string, never>>((o, c) => o[c]!, copie);
  Object.assign(id.startsWith('marche.') && cle in valeurs ? parent.valeurs! : parent, { [cle]: v });
  return copie as unknown as Saisie;
};

const affiches = (s: Saisie): ReadonlyMap<string, Champ | ChampMarche> => new Map([...champsDe(s), ...champsMarcheDe(s)].map((c) => [c.id, c]));

const masques = (s: Saisie) => identifiants(s).filter((id) => !affiches(s).has(id));

type Choix = { readonly nom: string; readonly personnes: '1' | '2'; readonly projet: Projet | null; readonly regimes: readonly string[] };

const CHOIX: readonly Choix[] = (['1', '2'] as const).flatMap((personnes) =>
  ([null, ...PROJETS] as const).flatMap((projet) =>
    [[], ['automatique'], ...Object.keys(REGIMES).map((r) => [r]), ['reel-foncier', 'lmnp-reel']].map((regimes) => ({
      nom: `${regimes.join(' et ') || 'aucun locatif'}, ${projet ?? 'sans déménagement'}, à ${personnes}`,
      personnes,
      projet,
      regimes,
    })),
  ),
);

type Montants = { readonly menage: Partial<Saisie['menage']>; readonly logement: { readonly prix?: null; readonly loyer?: null; readonly taxe?: null }; readonly locatif: Partial<Locatif> };

const PROPOSES = { prix: null, loyer: null, taxe: null };

const MONTANTS: readonly Montants[] = [
  { menage: { revenu1: 5000, epargne: 70000 }, logement: {}, locatif: {} },
  { menage: { revenu1: 9000, epargne: 150000, budget: 5000, enveloppe: 'compte-titres' }, logement: PROPOSES, locatif: { ...PROPOSES, apport: null } },
  { menage: { revenu1: 50000, revenu2: 50000, epargne: 1500000, budget: 20000, pension: 30000, enveloppe: 'assurance-vie', mode: 'capital-preserve' }, logement: {}, locatif: { prix: 900000, loyer: 7200, apport: 300000, cfe: 900, surface: 100 } },
];

const LOYER_MICRO_FONCIER = 1200;

function saisieDe({ personnes, projet, regimes }: Choix, { menage, logement, locatif }: Montants): Saisie {
  const { prix, loyer, taxe, age, surface } = SAISIE_COMPLETE.depart;
  const base: Saisie = { ...SAISIE_ESSENTIELLE, depart: { ...SAISIE_COMPLETE.depart, prevu: 'non' }, logementPlusGrand: { ...SAISIE_VIDE.logementPlusGrand, prix, loyer, taxe, age, surface, prevu: 'non' } };
  const s: Saisie = {
    ...base,
    menage: { ...base.menage, ...menage, personnes },
    logementAAcquerir: { ...base.logementAAcquerir, ...(projet ? { apport: 40000 } : {}), ...logement },
    ...(projet ? { [projet]: { ...base[projet], ...logement, prevu: 'oui' } } : {}),
    locatifs: [],
  };
  return regimes.reduce((x, regime, i) => {
    const bien = { ...biensLocatifs(SAISIE_COMPLETE)[0], ...locatif, nom: `Bien ${i}`, regime };
    return ajouterLocatif(x, regime === 'micro-foncier' && Number(bien.loyer) > LOYER_MICRO_FONCIER ? { ...bien, loyer: LOYER_MICRO_FONCIER } : bien);
  }, s);
}

const essais = ({ type, options, bornes: { min, max }, entier }: Champ | ChampMarche): readonly (string | number)[] => {
  if (type === 'choix') return options.map((o) => o.value);
  if (type === 'texte') return ['Autre nom'];
  return [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 0.5, 0.8, 1, 0].map((part) => min + part * (max - min)).map((v) => (entier ? Math.round(v) : v));
};

const VALEURS_MASQUEES: readonly Valeur[] = [null, 'illisible', -5, 0, 1, 25, 60000];

const ACHAT_APRES_LE_DEPART: readonly string[] = ['prix', 'taxe', 'copropriete', 'entretien', 'assuranceHabitation'].map((cle) => `depart.${cle}`);
const MISE_EN_LOCATION: readonly string[] = ['recuperables', 'assuranceBailleur', 'relocation', 'bail'].map((cle) => `logementAAcquerir.${cle}`);
const LOCATION: readonly string[] = ['marche.vacance', 'marche.gestion'];

function attendUnGroupe({ projet, regimes }: Choix, id: string): boolean {
  if (id.startsWith('logementPlusGrand.') || ACHAT_APRES_LE_DEPART.includes(id)) return true;
  return projet === 'logementPlusGrand' && (MISE_EN_LOCATION.includes(id) || (regimes.length === 0 && LOCATION.includes(id)));
}

describe('paramètres sans effet', () => {
  it('affiche le mobilier seulement si un bien locatif peut être meublé', () => {
    const presente = (regimes: readonly string[]) => affiches(saisieDe({ nom: '', personnes: '2', projet: 'depart', regimes }, MONTANTS[0]!)).has('marche.mobilier');
    expect([[], ['reel-foncier'], ['micro-foncier', 'reel-foncier']].map(presente)).toEqual([false, false, false]);
    expect([['automatique'], ['micro-bic'], ['reel-foncier', 'lmnp-reel']].map(presente)).toEqual([true, true, true]);
  });

  it.each(CHOIX)('ne masque que des paramètres sans effet\u202f: $nom', (choix) => {
    for (const montants of MONTANTS) {
      const s = saisieDe(choix, montants);
      const attendus = resultats(s);
      expect(attendus, JSON.stringify(verifier(s, ANNEE))).not.toBeNull();
      for (const id of masques(s)) for (const v of VALEURS_MASQUEES) expect(resultats(poser(s, id, v)), `${id} = ${v}`).toBe(attendus);
    }
  });

  it.each(CHOIX)('n’affiche que des paramètres qui peuvent changer un résultat ou qui attendent leur groupe de scénarios\u202f: $nom', (choix) => {
    const saisies = MONTANTS.map((m) => saisieDe(choix, m));
    const sansEffet = [...affiches(saisies[0]!)].filter(([id]) =>
      saisies.every((s) => {
        const avant = resultats(s);
        const c = affiches(s).get(id)!;
        return essais(c).every((v) => [avant, null].includes(resultats('onglet' in c ? c.ecrire(s, v) : { ...s, marche: c.ecrire(s.marche, v) })));
      }),
    );
    expect(sansEffet.map(([id]) => id)).toEqual([...affiches(saisies[0]!).keys()].filter((id) => attendUnGroupe(choix, id)));
  });

  const nu = saisieDe({ nom: '', personnes: '1', projet: null, regimes: ['reel-foncier'] }, MONTANTS[0]!);

  it.each(masques(nu))('ne signale aucune erreur sur %s masqué et illisible, et le garde dans un lien partagé', (id) => {
    const s = poser(nu, id, 'illisible');
    expect(verifier(s, ANNEE)).toEqual([]);
    const contenu = serialiser(s);
    expect('texte' in contenu && lire(contenu.texte)).toEqual({ saisie: s });
  });

  it('retrouve une valeur masquée, et son erreur, quand elle redevient utile', () => {
    const refus = (regime: string, mobilier: Valeur) => verifier(poser(poser(nu, 'marche.mobilier', mobilier), 'locatifs.0.regime', regime), ANNEE).map((e) => e.id);
    expect(refus('reel-foncier', 'illisible')).toEqual([]);
    expect(refus('lmnp-reel', 'illisible')).toEqual(['marche.mobilier']);
    expect(refus('lmnp-reel', 8000)).toEqual([]);
  });

  it('ne compte une hypothèse masquée dans aucun état visible et la garde', () => {
    const affiche = marcheAffiche(poser(nu, 'marche.mobilier', 8000));
    expect(avancesModifies(affiche)).toEqual([]);
    expect(profilDe(affiche)).toBe('prudent');
    expect(estRetablissable(affiche)).toBe(false);
    const pessimiste = changerProfil(affiche.marche, 'pessimiste');
    expect(profilDe({ ...affiche, marche: pessimiste })).toBe('pessimiste');
    expect(estRetablissable({ ...affiche, marche: pessimiste })).toBe(false);
    expect(pessimiste.mobilier).toBe(8000);
    const modifiee = { ...affiche, marche: { ...pessimiste, vacance: 0.2, evenementsMarche: [{ type: 'krach' as const, annee: 2030, ...TAUX_KRACH }] } };
    expect(avancesModifies(modifiee)).toEqual(['vacance']);
    expect(retablirMarche(modifiee)).toEqual({ ...marcheDuProfil('pessimiste'), mobilier: 8000 });
  });

  it('compte le mobilier modifié dès qu’il est affiché', () => {
    const affiche = marcheAffiche(poser(poser(nu, 'marche.mobilier', 8000), 'locatifs.0.regime', 'lmnp-reel'));
    expect(avancesModifies(affiche)).toEqual(['mobilier']);
    expect(profilDe(affiche)).toBeNull();
    expect(retablirMarche(affiche)).toEqual(marcheDuProfil('prudent'));
  });

  it('rétablit en un clic toutes les hypothèses affichées et garde les masquées', async () => {
    const valeur = fc.constantFrom(0, 0.03, 0.2, 60000, null, 'illisible');
    const evenements = fc.constantFrom<Saisie['marche']['evenementsMarche']>([], [{ type: 'krach', annee: 2030, ...TAUX_KRACH }], [{ type: 'stagnation', debut: ANNEE, duree: 30 }]);
    const cles = identifiants(nu).filter((id) => id.startsWith('marche.'));
    const modifications = fc.uniqueArray(fc.tuple(fc.constantFrom(...cles), valeur), { selector: ([id]) => id });
    await fc.assert(
      fc.property(fc.constantFrom(...CHOIX), fc.constantFrom('pessimiste', 'prudent', 'favorable'), modifications, evenements, (choix, profil, modifiees, evenementsMarche) => {
        const modele: Saisie = { ...saisieDe(choix, MONTANTS[0]!), marche: marcheDuProfil(profil) };
        const s = modifiees.reduce((x, [id, v]) => poser(x, id, v), { ...modele, marche: { ...modele.marche, evenementsMarche } });
        const marche = retablirMarche(marcheAffiche(s));
        const retablie = { ...s, marche };
        const gardees = modifiees.filter(([id]) => !affiches(retablie).has(id));
        expect(retablie).toEqual(gardees.reduce((x, [id, v]) => poser(x, id, v), modele));
        expect(estRetablissable(marcheAffiche(retablie))).toBe(false);
        expect(retablirMarche(marcheAffiche(retablie))).toEqual(marche);
      }),
    );
  });

  it('affiche toujours le champ vers lequel renvoie un scénario non proposé', () => {
    const variantes: readonly (readonly [string, Valeur])[] = [['menage.age', 32], ['menage.age', 58], ['logementAAcquerir.attente', 9], ['depart.age', 33], ['logementPlusGrand.age', 33], ['locatifs.0.loyer', 1310]];
    const vues = new Set<string>();
    for (const choix of CHOIX) {
      for (const [id, v] of variantes) {
        if (id.startsWith('locatifs') && choix.regimes.length === 0) continue;
        const s = poser(saisieDe(choix, MONTANTS[0]!), id, v);
        const calcul = calculer(s, ANNEE);
        if ('erreurs' in calcul) continue;
        for (const { cible } of calcul.simulations.flatMap(nonProposes)) {
          vues.add(cible.champ);
          if (cible.champ !== 'locatifs.ajout') expect(affiches(s).has(cible.champ), `${cible.champ}, ${choix.nom}`).toBe(true);
        }
      }
    }
    expect([...vues].sort()).toEqual(['locatifs.0.regime', 'locatifs.ajout', 'menage.depart']);
  });

  it('garde affiché un taux remplacé pendant toute la période, sans le contrôler', () => {
    const s = poser(poser(poser(nu, 'menage.age', 59), 'menage.duree', 25), 'marche.rendementPlacements', 'illisible');
    const bloquee: Saisie = { ...s, marche: { ...s.marche, evenementsMarche: [{ type: 'stagnation', debut: ANNEE, duree: 30 }] } };
    expect(affiches(bloquee).has('marche.rendementPlacements')).toBe(true);
    expect(verifier(bloquee, ANNEE)).toEqual([]);
    expect(profilDe(marcheAffiche(bloquee))).toBeNull();
    expect(resultats(bloquee)).toBe(resultats(poser(bloquee, 'marche.rendementPlacements', 0.15)));
  });

  it.each([
    ['logementAAcquerir.bail', champsLogementAAcquerir],
    ['menage.revenu2', champsMenage],
  ] as const)('garde %s encore masqué quand sa section est rétablie', (id, section) => {
    const s = poser(nu, id, 7);
    expect(retablir(s, section, 2027)).toEqual(poser(retablir(nu, section, 2027), id, 7));
  });

  it('ne propose pas de rétablir une section dont seule une valeur masquée est modifiée', () => {
    const s = poser(retablir(nu, champsLogementAAcquerir, 2027), 'logementAAcquerir.bail', 7);
    expect(retablir(s, champsLogementAAcquerir, 2027)).toBe(s);
    expect(retablir(poser(s, 'depart.prevu', 'oui'), champsLogementAAcquerir, 2027).logementAAcquerir.bail).toBeNull();
  });
});
