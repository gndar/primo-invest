import { useState, type ChangeEvent, type FocusEvent } from 'react';
import { nombreExact } from '../format';
import type { Champ } from '../saisie/champs';
import { lireNombre } from '../saisie/controle';
import type { Valeur } from '../saisie/saisie';

export function useBrouillon({ type, bornes }: Pick<Champ, 'type' | 'bornes'>, valeur: Valeur, onValeur: (v: Valeur) => void) {
  const [brouillon, setBrouillon] = useState<string | null>(null);
  return {
    type: 'text',
    inputMode: type === 'texte' || bornes.max <= 0 ? ('text' as const) : ('decimal' as const),
    autoComplete: 'off',
    value: brouillon ?? (typeof valeur === 'number' ? nombreExact(valeur) : (valeur ?? '')),
    onFocus: (e: FocusEvent<HTMLInputElement>) => e.currentTarget.select(),
    onBlur: () => setBrouillon(null),
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      const texte = e.target.value;
      setBrouillon(texte);
      onValeur(type === 'texte' ? (texte.trim() === '' ? null : texte) : lireNombre(texte, { bornes }));
    },
  };
}
