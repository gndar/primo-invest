import { useId } from 'react';
import styles from './Carte.module.css';
import grille from './Grille.module.css';
import { Icon } from './Icon';

export function CarteCle({ titre, nom, valeur, texte }: { titre: string; nom: string; valeur: number; texte: string }) {
  const id = useId();
  return (
    <section className={styles.cle} aria-labelledby={id} data-cle="">
      <p id={id} className={styles.titre}>
        {titre}
      </p>
      <p className={styles.nom} data-nom="">
        {nom}
      </p>
      <p className={styles.valeur} data-valeur={valeur}>
        {texte}
      </p>
    </section>
  );
}

export function LigneListe({ libelle, valeur, onOuvrir }: { libelle: string; valeur: string; onOuvrir: () => void }) {
  return (
    <div className={grille.grille}>
      <button type="button" className={grille.ligneListe} onClick={onOuvrir}>
        <span className={grille.ligneListeLibelle}>{libelle}</span>
        <span className={`${grille.valeur} ${grille.ligneListeValeur}`} data-valeur-liste="">
          {valeur}
        </span>
        <span className={grille.chevron} data-chevron="" aria-hidden="true">
          <Icon name="chevron" size="label" />
        </span>
      </button>
    </div>
  );
}
