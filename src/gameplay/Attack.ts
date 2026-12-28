import { type Ball, type Hit } from '../entities/Ball'
import { type Player } from '../entities/Player'
import { clamp, type Command, FIELD, physics, sign } from '../physics/PhysicsConfig'
export function attackZone(p: Player, b: Ball) {
  const forward = (b.x - p.x) * sign(p.side)
  const up = p.y - physics.playerHeight * physics.attackHeight - b.y
  return { forward, up, inside: forward >= -physics.attackBack && forward <= physics.attackReach && up >= -physics.attackBelow && up <= physics.attackAbove && (b.x - FIELD.center) * sign(p.side) <= b.radius }
}
export function strike(p: Player, b: Ball, input: Command): Hit | undefined {
  if (p.grounded || p.struck || p.swing < physics.windup || p.swing >= physics.windup + physics.active) return
  const zone = attackZone(p, b)
  if (!zone.inside) return
  const dir = sign(p.side)
  const clearance = FIELD.netTop - b.radius - b.y
  const aim = input.move * dir
  const perfect = Math.abs(p.swing - (physics.windup + physics.active * .5)) <= physics.sweetTime &&
    Math.abs(zone.forward - physics.sweetForward) < physics.sweetWidth && Math.abs(zone.up - physics.sweetUp) < physics.sweetHeight
  const feint = input.low && clearance >= physics.feintClearance
  const kind = feint ? 'feint' : perfect ? 'perfect' : 'smash'
  const power = perfect ? physics.smashMax : clamp(physics.smashMin + (FIELD.floor - p.y) * 1.65 + p.vx * dir * .19, physics.smashMin, physics.smashMax - 100)
  if (feint) {
    b.vx = dir * clamp(Math.abs(FIELD.center - b.x) * 1.05 + 160, 270, 560)
    b.vy = -clamp(Math.abs(FIELD.center - b.x) * 1.0 + 135, 155, 445)
  } else {
    const aimedDown = clamp(clearance * 3.2 + aim * 150, -330, clearance < physics.downClearance ? -40 : 490)
    b.vx = dir * Math.sqrt(Math.max(power * power - aimedDown * aimedDown, 0))
    b.vy = aimedDown
    const timeToNet = Math.max(0, (Math.abs(FIELD.center - b.x) - b.radius - FIELD.netWidth / 2) / Math.abs(b.vx))
    if (timeToNet > 0) {
      const maxRise = (clearance - 8 - .5 * physics.ballGravity * timeToNet ** 2) / timeToNet
      b.vy = clamp(Math.min(b.vy, maxRise), -520, 490)
    }
  }
  p.struck = true
  p.pose = .19
  p.action = 'hit'
  return kind
}
