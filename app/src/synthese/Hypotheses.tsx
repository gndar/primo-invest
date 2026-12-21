import { ChampsMarche } from '../formulaire/ChampsMarche';
import type { ChampMarche } from '../saisie/champsMarche';
import type { MarcheSaisi } from '../saisie/marche';
import type { Erreur, Fenetre } from '../saisie/verifier';
import { Sheet } from '../ui/Sheet';

export function FeuilleHypotheses({ open, marche, champs, fenetre, erreurs, onMarche, onFermer }: { open: boolean; marche: MarcheSaisi; champs: readonly ChampMarche[]; fenetre: Fenetre | null; erreurs: readonly Erreur[]; onMarche: (m: MarcheSaisi) => void; onFermer: () => void }) {
  return (
    <Sheet open={open} title="Hypothèses de marché" onRequestClose={onFermer}>
      <ChampsMarche marche={marche} champs={champs} fenetre={fenetre} erreurs={erreurs} onMarche={onMarche} />
    </Sheet>
  );
}
