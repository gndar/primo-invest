export type Pret = { capital: number; tauxAnnuel: number; dureeMois: number };

export function mensualite({ capital, tauxAnnuel, dureeMois }: Pret): number {
  if (tauxAnnuel === 0) return capital / dureeMois;
  const tauxMensuel = tauxAnnuel / 12;
  return (capital * tauxMensuel) / (1 - (1 + tauxMensuel) ** -dureeMois);
}
