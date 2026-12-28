import { FIELD, clamp, idle, physics, sign, type Command, type Move, type Side } from '../physics/PhysicsConfig'
import { predict, type Sample } from '../physics/Trajectory'
import { type Match } from './Match'
export const difficulty = ['easy', 'normal', 'hard', 'master'] as const
export type Difficulty = typeof difficulty[number]
export const aiProfiles = {
  easy: { reaction: .28, error: 90, aggression: .18, dive: false },
  normal: { reaction: .17, error: 50, aggression: .59, dive: false },
  hard: { reaction: .095, error: 22, aggression: .84, dive: true },
  master: { reaction: .05, error: 8, aggression: .97, dive: true },
}
export type AIState = 'idle' | 'defend' | 'track' | 'predict' | 'jump' | 'receive' | 'smash' | 'feint' | 'dive' | 'recover'
export class AIController {
  state: AIState = 'idle'
  target = 950
  landing?: Sample
  intercept?: Sample
  private timer = 0
  private seed: number
  private chance = .5
  private error = 0
  private lastTouch = -1
  private aim = 0
  constructor(readonly level: Difficulty, readonly side: Side = 1, seed = 94607) { this.seed = seed || 1 }
  private random() {
    this.seed ^= this.seed << 13
    this.seed ^= this.seed >>> 17
    this.seed ^= this.seed << 5
    return (this.seed >>> 0) / 2 ** 32
  }
  command(match: Match, dt = physics.step): Command {
    const profile = aiProfiles[this.level]
    const p = match.world.players[this.side]
    const rival = match.world.players[this.side === 0 ? 1 : 0]
    const b = match.world.ball
    const direction = sign(this.side)
    if (match.phase !== 'rally') {
      this.lastTouch = -1
      this.timer = profile.reaction * .68
      this.state = 'idle'
      return { ...idle, attack: match.phase === 'serve' && match.server === this.side && match.time < 1.1 }
    }
    this.timer -= dt
    if (this.timer <= 0) {
      this.timer += profile.reaction
      if (this.lastTouch !== match.touches) {
        this.lastTouch = match.touches
        this.error = (this.random() * 2 - 1) * profile.error
        this.chance = this.random()
      }
      const forecast = predict(b)
      this.landing = forecast.landing
      const own = (x: number) => (x - FIELD.center) * direction < -25
      const reachTime = (x: number) => Math.abs(x - p.x) / physics.moveSpeed + (Math.sign(x - p.x) * p.vx < 0 ? .12 : .044)
      this.intercept = forecast.points.find(s => own(s.x) && s.vy > 0 && s.y > 295 && s.y < 432 &&
        s.t > .12 && reachTime(s.x - direction * 42) < s.t + .12)
      const canAttack = this.chance < profile.aggression
      const fallback = forecast.points.find(s => own(s.x) && s.y >= 460 && s.vy >= 0)
      const defend = forecast.landing && own(forecast.landing.x) ? fallback ?? forecast.landing : undefined
      this.target = canAttack && this.intercept ? this.intercept.x - direction * 39 + this.error * .65 :
        defend ? defend.x + this.error : FIELD.center - direction * (forecast.cross ? 300 : 333)
      this.target = this.side === 0 ? clamp(this.target, 96, 595) : clamp(this.target, 685, 1184)
      this.aim = (rival.x - FIELD.center) * direction > 365 ? 1 : -1
      this.state = canAttack && this.intercept ? 'jump' : defend ? 'predict' : forecast.cross ? 'track' : 'defend'
    }
    if (p.dive > 0) {
      this.state = p.dive > physics.diveRecovery ? 'dive' : 'recover'
      return idle
    }
    const gap = this.target - p.x
    const stop = p.vx * Math.abs(p.vx) / (2 * (p.grounded ? physics.groundBrake : physics.airAccel))
    const move: Move = Math.abs(gap - stop) > 12 ? gap - stop > 0 ? 1 : -1 : 0
    const forward = (b.x - p.x) * direction
    const up = p.y - physics.playerHeight * physics.attackHeight - b.y
    const wantsFeint = this.level === 'master' && this.aim > 0 && Math.abs(b.x - FIELD.center) < 280
    const jump = p.grounded && this.chance < profile.aggression && this.intercept !== undefined && Math.abs(gap) < 37 &&
      b.y > 246 && b.y < 406 && b.vy > -15 && Math.abs(b.x + b.vx * .24 - (p.x + direction * 38)) < 77
    const lead = this.level === 'master' ? physics.windup + physics.active * .5 : .055
    const forwardAtSwing = forward + (b.vx - p.vx) * direction * lead
    const upAtSwing = up + (p.vy - b.vy) * lead
    const highApproach = this.level === 'master' && up > physics.attackAbove && p.vy < b.vy
    if (!p.grounded && p.swing < 0 && forwardAtSwing > -23 && forwardAtSwing < (highApproach ? 84 : 76) &&
        upAtSwing > -22 && upAtSwing < (highApproach ? 96 : 72)) {
      this.state = wantsFeint ? 'feint' : 'smash'
      return { move: wantsFeint ? move : (direction * this.aim) as Move, jump: false, attack: true, low: wantsFeint }
    }
    if (profile.dive && p.grounded && b.vy > 240 && b.y > 442 && (b.x - FIELD.center) * direction < -30) {
      const dashGap = b.x + b.vx * .115 - p.x
      if (Math.abs(dashGap) > 68 && Math.abs(dashGap) < 147) {
        this.state = 'dive'
        return { move: dashGap > 0 ? 1 : -1, jump: false, attack: true, low: false }
      }
    }
    if (Math.abs(gap) <= 22 && !jump && this.state === 'predict') this.state = 'receive'
    return { move: p.swing >= 0 && !wantsFeint ? (direction * this.aim) as Move : move, jump, attack: false, low: wantsFeint }
  }
}
