import { useEffect, useState, type ReactNode } from 'react';
import { champsLocatif, champsMenage, champsResidence, champsSuivante, nomLocatif, type Champ, type Onglet } from '../saisie/champs';
import { champsMarcheDe } from '../saisie/champsMarche';
import type { Cible } from '../saisie/cibles';
import { Partager } from '../partage/Partager';
import { retablir } from '../saisie/propositions';
import { ajouterLocatif, LOCATIFS_MAX, retirerLocatif, type Saisie as SaisieMenage } from '../saisie/saisie';
import { fenetreDe, type Erreur } from '../saisie/verifier';
import { Entete } from '../ui/Entete';
import { PourLecteurEcran } from '../ui/PourLecteurEcran';
import { Segmented } from '../ui/Segmented';
import { ChampsMarche } from './ChampsMarche';
import styles from './Formulaire.module.css';
import { Ligne } from './Ligne';
import { Repli } from './Repli';

const ONGLETS: readonly { value: Onglet; label: string }[] = [
  { value: 'menage', label: 'Ménage' },
  { value: 'residence', label: 'Résidence' },
  { value: 'locatifs', label: 'Locatifs' },
  { value: 'marche', label: 'Marché' },
];

type Edition = { readonly saisie: SaisieMenage; readonly erreurs: readonly Erreur[]; readonly cible: Cible['champ'] | null; readonly onSaisie: (s: SaisieMenage) => void };

function Champs({ titre, action, champs, saisie, erreurs, cible, onSaisie }: Edition & { titre: string; action?: ReactNode; champs: readonly Champ[] }) {
  const erreurDe = (c: Champ) => {
    const e = erreurs.find((x) => x.id === c.id);
    return e && !e.manquant ? e.message : null;
  };
  const rendre = (c: Champ) => (
    <Ligne key={c.id} champ={c} valeur={c.valeur(saisie)} proposition={c.proposition(saisie)} erreur={erreurDe(c)} autoFocus={c.id === cible} onValeur={(v) => onSaisie(c.ecrire(saisie, v))} />
  );
  const retablie = retablir(saisie, champs);
  const avances = champs.filter((c) => !c.essentiel);
  return (
    <section className={styles.formulaire} aria-label={titre}>
      <div className={styles.entete}>
        <h2>{titre}</h2>
        {retablie !== saisie && (
          <button type="button" className={styles.actionDeSection} onClick={() => onSaisie(retablie)}>
            Rétablir<PourLecteurEcran> les valeurs proposées</PourLecteurEcran>
          </button>
        )}
        {action}
      </div>
      {champs.filter((c) => c.essentiel).map(rendre)}
      {avances.length > 0 && (
        <Repli titre="Paramètres avancés" force={avances.some((c) => erreurs.some((e) => e.id === c.id))} ouvertInitial={avances.some((c) => c.id === cible)}>
          {avances.map(rendre)}
        </Repli>
      )}
    </section>
  );
}

export function Saisie({ saisie, erreurs, anneeDepart, ongletInitial, cibleInitiale, onSaisie }: Omit<Edition, 'cible'> & { anneeDepart: number; ongletInitial: Onglet; cibleInitiale: Cible | null }) {
  const [onglet, setOnglet] = useState(ongletInitial);
  const [cible, setCible] = useState(cibleInitiale?.champ ?? null);
  useEffect(() => setCible(null), []);
  const edition = { saisie, erreurs, cible, onSaisie };
  return (
    <>
      <Entete titre="Saisie">
        <Partager saisie={saisie} />
      </Entete>
      <Segmented legend="Section" options={ONGLETS} value={onglet} onChange={setOnglet} fill />
      {onglet === 'menage' && <Champs titre="Ménage" champs={champsMenage(saisie)} {...edition} />}
      {onglet === 'residence' && (
        <>
          <Champs titre="Logement actuel" champs={champsResidence(saisie)} {...edition} />
          <Champs titre="Logement à la retraite" champs={champsSuivante(saisie)} {...edition} />
        </>
      )}
      {onglet === 'locatifs' && (
        <>
          {saisie.locatifs.map((_, rang) => {
            const champs = champsLocatif(saisie, rang);
            return (
              <Champs
                key={`${rang}/${saisie.locatifs.length}`}
                titre={nomLocatif(saisie, rang)}
                action={
                  <button type="button" className={styles.actionDeSection} onClick={() => onSaisie(retirerLocatif(saisie, rang))}>
                    Retirer
                  </button>
                }
                champs={champs}
                {...edition}
              />
            );
          })}
          {saisie.locatifs.length < LOCATIFS_MAX && (
            <button type="button" className={styles.action} autoFocus={cible === 'locatifs.ajout'} onClick={() => onSaisie(ajouterLocatif(saisie))}>
              Ajouter un bien locatif
            </button>
          )}
        </>
      )}
      {onglet === 'marche' && (
        <ChampsMarche
          marche={saisie.marche}
          champs={champsMarcheDe(saisie)}
          fenetre={fenetreDe(saisie, anneeDepart)}
          erreurs={erreurs}
          onMarche={(marche) => onSaisie({ ...saisie, marche })}
        />
      )}
    </>
  );
}
