import { ChampsMarche } from '../formulaire/ChampsMarche';
import type { MarcheAffiche } from '../saisie/champsMarche';
import type { MarcheSaisi } from '../saisie/marche';
import type { Erreur, Fenetre } from '../saisie/verifier';
import { Sheet } from '../ui/Sheet';

export function FeuilleHypotheses({ open, affiche, fenetre, erreurs, onMarche, onFermer }: { open: boolean; affiche: MarcheAffiche; fenetre: Fenetre | null; erreurs: readonly Erreur[]; onMarche: (m: MarcheSaisi) => void; onFermer: () => void }) {
  return (
    <ChampsMarche
      affiche={affiche}
      fenetre={fenetre}
      erreurs={erreurs}
      onMarche={onMarche}
      cadre={(retablir, champs) => (
        <Sheet open={open} title="Hypothèses de marché" actions={retablir} onRequestClose={onFermer}>
          {champs}
        </Sheet>
      )}
    />
  );
}
