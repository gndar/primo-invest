import { ChampsMarche } from '../formulaire/ChampsMarche';
import type { MarcheSaisi } from '../saisie/marche';
import type { Erreur, Fenetre } from '../saisie/verifier';
import { Sheet } from '../ui/Sheet';

export function FeuilleHypotheses({ open, marche, fenetre, erreurs, onMarche, onFermer }: { open: boolean; marche: MarcheSaisi; fenetre: Fenetre | null; erreurs: readonly Erreur[]; onMarche: (m: MarcheSaisi) => void; onFermer: () => void }) {
  return (
    <Sheet open={open} title="Hypothèses de marché" onRequestClose={onFermer}>
      <ChampsMarche marche={marche} fenetre={fenetre} erreurs={erreurs} onMarche={onMarche} />
    </Sheet>
  );
}
