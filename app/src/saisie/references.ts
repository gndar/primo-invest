import type { ValeurSourcee } from '../moteur/simuler';

export type Reference = ValeurSourcee & { readonly libelle: string; readonly note: string };

const NOTE = 'docs/research/valeurs-proposees.md';
const NOTE_MARCHE = 'docs/research/hypotheses-marche.md';
const reference = (valeur: number, libelle: string, source: string, date: string): Reference => ({ valeur, libelle, source, date, note: NOTE });

const SDES = 'SDES, compte du logement 2025\u202f; Insee Première n° 2090';

export const REFERENCES = {
  tauxPret: reference(3.72, 'Moyenne sur 25 ans', 'Observatoire Crédit Logement / CSA', '2026-11'),
  dureePret: reference(25, 'Durée maximale du HCSF', 'HCSF, décision D-HCSF-2021-7', '2021-09-29'),
  assuranceEmprunteur: reference(0.21, 'Contrat de banque à 35 ans', 'CCSF, bilan de l’assurance emprunteur 2023', '2023-12-12'),
  garantieFixe: reference(650, 'Caution bancaire', 'Crédit Logement, simulateur de frais de garantie', '2026-12-21'),
  garantieTaux: reference(0.01, 'Caution bancaire', 'Crédit Logement, simulateur de frais de garantie', '2026-12-21'),
  formalites: reference(1260, 'Exemple d’un office notarial', 'Office 1512 Notaires, provision pour un appartement de 200\u202f000€', '2019-01-01'),
  coproprieteM2: reference(25, 'Médiane Aix-Marseille', 'ADIL 13, observatoire des charges de copropriété, exercice 2024', '2026-11'),
  chargesLocataireM2: reference(13, 'Charges locatives', 'ANIL, observatoires locaux des loyers, données 2022', '2024-03'),
  entretienM2: reference(9, 'Petits travaux', SDES, '2026-09'),
  entretienBailleurM2: reference(9, 'Convention, comme un logement occupé', SDES, '2026-09'),
  assuranceProprietaire: reference(325, 'Moyenne d’un appartement', 'France Assureurs, assurance habitation en 2025, hors taxes', '2026'),
  assuranceLocataire: reference(193, 'Moyenne d’un appartement', 'France Assureurs, assurance habitation en 2025, hors taxes', '2026'),
  assuranceBailleur: reference(191, 'Moyenne d’un logement loué', 'France Assureurs, assurance habitation en 2025, hors taxes', '2026'),
  relocationM2: reference(13, 'Plafond en zone tendue', 'Décret n° 2014-890\u202f; ADIL 44', '2026-02-27'),
  terrain: reference(20, 'Forfait légal', 'CGI art. 31\u202f; service-public.gouv.fr F39735', '2026-11-20'),
  depart: reference(64, 'Âge légal', 'service-public.gouv.fr F14043', '2026-08-14'),
  dureeRetraite: reference(26, 'Moyenne de la génération 1995', 'COR, rapport annuel de juin 2026', '2026-06'),
} as const satisfies Record<string, Reference>;

export const DUREE_BAIL: Reference = { valeur: 2, libelle: 'Durée médiane d’un bail', source: 'Clameur, dossier de presse', note: NOTE_MARCHE, date: '2026-04-28' };
export const DUREE_MOBILIER: Reference = { valeur: 10, libelle: 'Amortissement du mobilier', source: 'BOI-BIC-AMT-10-40-30', note: NOTE_MARCHE, date: '2013-09-23' };
