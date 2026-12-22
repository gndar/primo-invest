import { useEffect, useState, type ReactNode } from 'react';
import { champsLocatif, champsLogementAAcquerir, champsDepart, champsLogementPlusGrand, champsMenage, nomLocatif, type Champ, type Onglet } from '../saisie/champs';
import { marcheAffiche } from '../saisie/champsMarche';
import type { Cible, Signalements } from '../saisie/cibles';
import { Partager } from '../partage/Partager';
import { retablir, type ChampsDeSection } from '../saisie/propositions';
import { ajouterLocatif, biensLocatifs, LOCATIFS_MAX, retirerLocatif, type Saisie as SaisieMenage } from '../saisie/saisie';
import { fenetreDe, type Erreur } from '../saisie/verifier';
import { Entete } from '../ui/Entete';
import { Section } from '../ui/Section';
import { Segmented } from '../ui/Segmented';
import { ChampsMarche } from './ChampsMarche';
import styles from './Formulaire.module.css';
import { Ligne } from './Ligne';
import { Repli } from './Repli';
import { Retablir } from './Retablir';

const ONGLETS: readonly { value: Onglet; label: string }[] = [
  { value: 'menage', label: 'Ménage' },
  { value: 'logement', label: 'Logement' },
  { value: 'locatifs', label: 'Locatifs' },
  { value: 'marche', label: 'Marché' },
];

type Edition = { readonly saisie: SaisieMenage; readonly anneeDepart: number; readonly erreurs: readonly Erreur[]; readonly signalements: Signalements; readonly cible: Cible['champ'] | null; readonly onSaisie: (s: SaisieMenage) => void };

function Champs({ titre, action, champsDeSection, saisie, erreurs, signalements, anneeDepart, cible, onSaisie }: Edition & { titre: string; action?: ReactNode; champsDeSection: ChampsDeSection }) {
  const champs = champsDeSection(saisie);
  const erreurDe = (c: Champ) => {
    const e = erreurs.find((x) => x.id === c.id);
    return e && !e.manquant ? e.message : null;
  };
  const rendre = (c: Champ) => (
    <Ligne key={c.id} champ={c} valeur={c.valeur(saisie)} proposition={c.proposition(saisie)} erreur={erreurDe(c)} signalements={signalements.get(c.id)} autoFocus={c.id === cible} onValeur={(v) => onSaisie(c.ecrire(saisie, v))} />
  );
  const retablie = retablir(saisie, champsDeSection, anneeDepart);
  const avances = champs.filter((c) => !c.essentiel);
  return (
    <Section
      titre={titre}
      className={styles.formulaire}
      actions={
        <>
          {retablie !== saisie && <Retablir valeurs="proposées" onRetablir={() => onSaisie(retablie)} />}
          {action}
        </>
      }
    >
      {champs.filter((c) => c.essentiel).map(rendre)}
      {avances.length > 0 && (
        <Repli titre="Paramètres avancés" force={avances.some((c) => signalements.has(c.id) || erreurs.some((e) => e.id === c.id))} ouvertInitial={avances.some((c) => c.id === cible)}>
          {avances.map(rendre)}
        </Repli>
      )}
    </Section>
  );
}

export function Saisie({ saisie, erreurs, signalements, anneeDepart, ongletInitial, cibleInitiale, onSaisie, onParcours }: Omit<Edition, 'cible'> & { ongletInitial: Onglet; cibleInitiale: Cible | null; onParcours: (depart: Onglet) => void }) {
  const [onglet, setOnglet] = useState(ongletInitial);
  const [cible, setCible] = useState(cibleInitiale?.champ ?? null);
  useEffect(() => setCible(null), []);
  const edition = { saisie, anneeDepart, erreurs, signalements, cible, onSaisie };
  return (
    <>
      <Entete titre="Saisie" logo>
        <Partager saisie={saisie} />
      </Entete>
      <Segmented legend="Section" options={ONGLETS} value={onglet} onChange={setOnglet} fill />
      {onglet === 'menage' && <Champs titre="Ménage" champsDeSection={champsMenage} {...edition} />}
      {onglet === 'logement' && (
        <>
          <Champs titre="Logement à acquérir" champsDeSection={champsLogementAAcquerir} {...edition} />
          <Champs titre="Départ" champsDeSection={champsDepart} {...edition} />
          <Champs titre="Logement plus grand" champsDeSection={champsLogementPlusGrand} {...edition} />
        </>
      )}
      {onglet === 'locatifs' && (
        <>
          {biensLocatifs(saisie).map((_, rang) => (
            <Champs
              key={`${rang}/${biensLocatifs(saisie).length}`}
              titre={nomLocatif(saisie, rang)}
              action={
                <button type="button" className={styles.actionDeSection} onClick={() => onSaisie(retirerLocatif(saisie, rang))}>
                  Retirer
                </button>
              }
              champsDeSection={(s) => champsLocatif(s, rang)}
              {...edition}
            />
          ))}
          {biensLocatifs(saisie).length < LOCATIFS_MAX && (
            <button type="button" className={styles.action} autoFocus={cible === 'locatifs.ajout'} onClick={() => onSaisie(ajouterLocatif(saisie))}>
              Ajouter un bien locatif
            </button>
          )}
        </>
      )}
      {onglet === 'marche' && (
        <ChampsMarche
          affiche={marcheAffiche(saisie)}
          fenetre={fenetreDe(saisie, anneeDepart)}
          erreurs={erreurs}
          onMarche={(marche) => onSaisie({ ...saisie, marche })}
          cadre={(retablir, champs) => (
            <Section titre="Hypothèses de marché" className={styles.hypotheses} actions={retablir}>
              {champs}
            </Section>
          )}
        />
      )}
      <button type="button" className={styles.reprendre} onClick={() => onParcours(onglet)}>
        Reprendre le parcours guidé
      </button>
    </>
  );
}
