export type Target = 5 | 7 | 11 | 15
export function wins(score: number, other: number, target: Target) {
  return score >= target + 4 || (score >= target && score - other >= 2)
}
export const opposite = (side: 0 | 1): 0 | 1 => side === 0 ? 1 : 0
