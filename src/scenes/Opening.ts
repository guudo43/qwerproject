import { clamp } from '../physics/PhysicsConfig'

export const venueShotDuration = 2.4
export const openingDuration = 4.15

export function openingEase(value: number) {
  const t = clamp(value, 0, 1)
  return t * t * (3 - 2 * t)
}
