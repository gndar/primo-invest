import json
import sys
from pathlib import Path

from oracle.cas import tous

DOSSIER = Path(__file__).resolve().parents[1] / "cas"


def contenu(cas: dict) -> str:
    return json.dumps(cas, ensure_ascii=False, indent=2) + "\n"


def attendus() -> dict[Path, str]:
    return {DOSSIER / chemin: contenu(cas) for chemin, cas in tous().items()}


def commites() -> dict[Path, str]:
    return {p: p.read_text(encoding="utf-8") for p in DOSSIER.rglob("*.json")}


def ecrire() -> None:
    cibles = attendus()
    for chemin in commites().keys() - cibles.keys():
        chemin.unlink()
    for chemin, texte in cibles.items():
        chemin.parent.mkdir(parents=True, exist_ok=True)
        chemin.write_text(texte, encoding="utf-8")
    print(f"{len(cibles)} cas écrits dans {DOSSIER}")


def verifier() -> int:
    cibles, presents = attendus(), commites()
    ecarts = [f"manquant : {p.relative_to(DOSSIER)}" for p in cibles.keys() - presents.keys()]
    ecarts += [f"en trop : {p.relative_to(DOSSIER)}" for p in presents.keys() - cibles.keys()]
    ecarts += [f"différent : {p.relative_to(DOSSIER)}" for p in cibles.keys() & presents.keys() if cibles[p] != presents[p]]
    if ecarts:
        print("Les cas commités ne correspondent plus à l'oracle. Lancer npm run oracle.", file=sys.stderr)
        print("\n".join(sorted(ecarts)), file=sys.stderr)
        return 1
    print(f"{len(cibles)} cas conformes à l'oracle")
    return 0


if __name__ == "__main__":
    if sys.argv[1:] == ["--verifier"]:
        sys.exit(verifier())
    if sys.argv[1:]:
        sys.exit(f"argument inconnu : {' '.join(sys.argv[1:])}")
    ecrire()
