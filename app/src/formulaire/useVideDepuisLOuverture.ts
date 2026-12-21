import { useState } from 'react';

export function useVideDepuisLOuverture(vide: boolean): boolean {
  const [depuisLOuverture, setDepuisLOuverture] = useState(vide);
  if (depuisLOuverture && !vide) setDepuisLOuverture(false);
  return depuisLOuverture && vide;
}
