import { type Match } from '../gameplay/Match'
import { clamp, FIELD, physics, sign } from '../physics/PhysicsConfig'
import { type AthletePose } from '../rendering/Athletes'
import { mix } from './Pose'

const followThrough = .23
const smooth = (t: number) => t * t * (3 - 2 * t)

export function poseServe(match: Match, pose: AthletePose, alpha: number) {
  const server = match.world.players[match.server]
  const face = sign(match.server)
  if (match.phase === 'countdown' || match.phase === 'serve') {
    const left = match.serveWindupLeft
    const progress = left === null ? 0 : clamp(1 - (left - physics.step * alpha) / physics.serveWindup, 0, 1)
    const toss = clamp((progress - .16) / .84, 0, 1)
    const strike = smooth(clamp((progress - .58) / .42, 0, 1))
    const rise = smooth(clamp((progress - .22) / .75, 0, 1)) * 88
    const dip = Math.sin(Math.PI * clamp(progress / .31, 0, 1)) * 8
    const ballX = server.x + face * mix(40, 0, toss)
    const ballY = mix(server.y - 82 + dip, physics.serveY, toss) - Math.sin(Math.PI * toss) * 34
    const y = pose.y - rise + dip
    const handX = mix(mix(40, 16, smooth(toss)), -5, strike)
    const handY = mix(-65 + Math.sin(toss * Math.PI) * 29, physics.serveY + 17 - y, strike)
    const player: AthletePose = {
      ...pose, y, face, stretch: 1, squash: 1, tilt: 0,
      stride: rise > 4 ? 8 : 0, airborne: rise > 4, arm: mix(-.3, -.88, strike), mood: 'focus', look: 1,
      serveHand: [handX, handY],
    }
    return { player, ball: { x: ballX, y: ballY, angle: toss * face * Math.PI * 2 } }
  }
  if (match.phase !== 'rally' || match.touches !== 1 || match.rallyTime >= followThrough) return
  const recovery = clamp((match.rallyTime + alpha * physics.step) / followThrough, 0, 1)
  const motion = smooth(recovery)
  const player: AthletePose = {
    ...pose, y: Math.min(pose.y, FIELD.floor - (1 - motion) * 88), face, airborne: pose.airborne || recovery < .87, stride: mix(8, pose.stride, motion),
    stretch: mix(1, pose.stretch, motion), squash: mix(1, pose.squash, motion), tilt: mix(0, pose.tilt, motion),
    serveHand: [mix(-5, 47, Math.sin(recovery * Math.PI / 2)), mix(-64, -37, motion)],
  }
  return { player }
}
