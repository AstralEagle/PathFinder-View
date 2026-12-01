export type DistanceUnit = 'ft' | 'm';

/** Conversion de la VF : 5 pieds = 1,5 mètre (une case). */
export function feetToMeters(feet: number): number {
  return Math.round((feet / 5) * 1.5 * 10) / 10;
}

/** Nombre de cases (1 case = 5 pieds = 1,5 m), arrondi à la case entière inférieure. */
export function feetToSquares(feet: number): number {
  return Math.max(0, Math.floor(feet / 5));
}

/** « 1 case », « 6 cases ». */
export function formatSquares(feet: number): string {
  const n = feetToSquares(feet);
  return `${n} case${n > 1 ? 's' : ''}`;
}

/** « 30 pieds » ou « 9 m ». */
export function formatDistance(feet: number, unit: DistanceUnit): string {
  if (unit === 'm') {
    return `${feetToMeters(feet).toLocaleString('fr-FR')} m`;
  }
  return `${feet} pieds`;
}
