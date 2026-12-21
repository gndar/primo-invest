import styles from './Carte.module.css';
import grille from './Grille.module.css';
import { Icon } from './Icon';
import { Section } from './Section';

export function CarteCle({ titre, nom, valeur, texte }: { titre: string; nom: string; valeur: number; texte: string }) {
  return (
    <Section titre={titre} className={styles.cle} data-cle="">
      <p className={styles.nom} data-nom="">
        {nom}
      </p>
      <p className={styles.valeur} data-valeur={valeur}>
        {texte}
      </p>
    </Section>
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
