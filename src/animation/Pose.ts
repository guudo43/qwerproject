import { type Player } from '../entities/Player'
import { type Ball } from '../entities/Ball'
import { clamp, physics, sign } from '../physics/PhysicsConfig'
import { type AthletePose } from '../rendering/Athletes'
type Reaction = 'neutral' | 'point' | 'lost' | 'win' | 'defeat'
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function poseOf(p: Player, b: Ball, alpha: number, time: number, reaction: Reaction): AthletePose {
  const x = mix(p.px, p.x, alpha), y = mix(p.py, p.y, alpha)
  const run = Math.min(1, Math.abs(p.vx) / physics.moveSpeed)
  const cycle = Math.sin(time * 17 + p.side * Math.PI)
  const blink = (time + p.side * 1.3) % 4.3 > 4.18
  let stretch = 1 + Math.sin(time * 4 + p.side) * .026
  let squash = 2 - stretch
  let tilt = run * .13
  let arm = cycle * run * .57 - .15
  let charge = 0
  let mood: AthletePose['mood'] = blink ? 'blink' : 'focus'
  let face = p.facing
  let offset = 0
  if (!p.grounded) {
    stretch = 1 + clamp(-p.vy / 4600, -.09, .12)
    squash = 2 - stretch
    arm = p.vy < 0 ? -.9 : -.52
    tilt = p.vy < 0 ? -.13 : .14
  }
  if (p.action === 'jump' && p.pose > .074) { stretch = .84; squash = 1.09; arm = .25 }
  if (p.action === 'turn' && p.pose > 0) { squash = .83 + (.075 - p.pose) * 2; tilt = -.26 }
  if (p.action === 'land' && p.pose > 0) { stretch -= .19 * p.pose / .13; squash += .13 * p.pose / .13 }
  if (p.action === 'receive' && p.pose > 0) { stretch -= p.pose * .73; squash += p.pose * .65; arm = -.76 }
  if (p.swing >= 0) {
    face = sign(p.side)
    charge = p.swing < physics.windup + physics.active ? .68 : .1
    if (p.swing < physics.windup) { arm = -2.13; tilt = -.24 }
    else if (p.action === 'hit' && p.pose > 0) { arm = -.7 + (.19 - p.pose) * 8; tilt = .27 }
    else if (p.swing < physics.windup + physics.active) { arm = -1.63; tilt = -.19 }
    else { arm = .22; tilt = .21 * (1 - p.swing / .32) }
  }
  if (p.dive > 0) {
    face = p.diveDirection
    const active = p.dive > physics.diveRecovery
    const t = active ? 1 : p.dive / physics.diveRecovery
    stretch = 1 - t * .52
    squash = 1 + t * .27
    tilt = t * .66
    arm = -.98 * t
  }
  if (reaction === 'point' || reaction === 'win') {
    face = sign(p.side)
    mood = 'joy'
    arm = -1.8 + Math.sin(time * 14) * .48
    tilt = Math.sin(time * 9) * .17
    offset = -Math.max(0, Math.sin(time * 11)) * (reaction === 'win' ? 32 : 15)
  } else if (reaction === 'lost' || reaction === 'defeat') {
    mood = 'sad'
    stretch = .83
    tilt = -.17
    arm = .15
  }
  return { x, y: y + offset, face, stretch, squash, tilt, stride: p.grounded ? cycle * run * 18 : 9, arm, airborne: !p.grounded, charge, mood,
    look: Math.round(clamp((b.x - p.x) * face / 56, -1, 1)) }
}
