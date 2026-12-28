import { type Ball } from '../entities/Ball'
import { type Player } from '../entities/Player'
import { FIELD, clamp, idle, physics, sign, type Command, type Move, type Side } from '../physics/PhysicsConfig'
import { predict, type Sample } from '../physics/Trajectory'
import { World } from '../physics/World'
import { attackZone } from './Attack'

interface Plan {
  move: Move
  stop: number
  jump: number
  attack: number
  aim: Move
  low: boolean
}
interface Trial {
  score: number
  contact: number
  firstSwing: number
  bestSwing: number
}
const directions = [-1, 0, 1] as const
const wait = Number.POSITIVE_INFINITY
const approach = (move: Move, jump = -1, stop = wait): Plan => ({ move, stop, jump, attack: -1, aim: move, low: false })
const playsHit = (kind: string) =>
  kind === 'receive' || kind === 'dive' || kind === 'smash' || kind === 'perfect' || kind === 'feint'

export class MasterTactics {
  private readonly scratch = new World()
  private readonly rivalSide: Side
  private touch = -1
  private scansIn = 0
  private committed?: { plan: Plan; frame: number; contact: number }

  constructor(private readonly side: Side) { this.rivalSide = side === 0 ? 1 : 0 }

  reset() {
    this.touch = -1
    this.scansIn = 0
    this.committed = undefined
  }

  command(world: World, touches: number, forecast: readonly Sample[]): Command | undefined {
    if (this.touch !== touches) {
      this.reset()
      this.touch = touches
    }
    if (this.committed) {
      const { plan, frame, contact } = this.committed
      if (frame <= contact) {
        this.committed.frame++
        return this.input(plan, frame)
      }
      this.committed = undefined
    }
    if (--this.scansIn > 0) return
    this.scansIn = 8

    const player = world.players[this.side]
    if (player.dive > 0 || !forecast.some(sample => sample.t <= .71 &&
      (sample.x - FIELD.center) * sign(this.side) < 0 && sample.y > 238 &&
      Math.abs(sample.x - player.x) < physics.moveSpeed * sample.t + physics.attackReach + 30)) return

    const frames = Math.ceil(.73 / physics.step)
    let best: { plan: Plan; contact: number; score: number } | undefined
    const consider = (plan: Plan, trial: Trial) => {
      if (trial.contact >= 0 && (!best || trial.score > best.score)) {
        best = { plan, contact: trial.contact + 1, score: trial.score }
      }
    }

    for (const move of directions) {
      for (const jump of player.grounded ? [-1, 0, 12, 24, 36] : [-1]) {
        const setup = approach(move, jump)
        const trial = this.simulate(world, setup, frames, true)
        consider(setup, trial)
        if (trial.firstSwing === -1 || player.swing >= 0) continue

        const sweet = Math.round((physics.windup + physics.active * .5) / physics.step)
        const windup = Math.ceil(physics.windup / physics.step)
        const first = Math.max(0, trial.firstSwing - sweet)
        const late = Math.max(0, trial.bestSwing - windup)
        for (const attack of first === late ? [first] : [first, late]) {
          for (const aim of directions) {
            const shot = { ...setup, attack, aim }
            consider(shot, this.simulate(world, shot, frames, false))
          }
          const drop = { ...setup, attack, low: true }
          consider(drop, this.simulate(world, drop, frames, false))
        }
      }
      if (move === 0 || !player.grounded) continue
      for (const stop of [8, 20]) {
        const brake = approach(move, -1, stop)
        consider(brake, this.simulate(world, brake, frames, false))
      }
      for (const attack of [0, 9, 18]) {
        const dive = { ...approach(move), attack }
        consider(dive, this.simulate(world, dive, frames, false))
      }
    }
    if (!best) return
    this.committed = { plan: best.plan, contact: best.contact, frame: 1 }
    return this.input(best.plan, 0)
  }

  private input(plan: Plan, frame: number): Command {
    const swinging = plan.attack >= 0 && frame >= plan.attack
    const move = swinging ? plan.aim : frame >= plan.stop ? 0 : plan.move
    return { move, jump: frame === plan.jump, attack: frame === plan.attack, low: swinging && plan.low }
  }

  private simulate(source: World, plan: Plan, frames: number, scout: boolean): Trial {
    const w = this.scratch
    Object.assign(w.players[0], source.players[0])
    Object.assign(w.players[1], source.players[1])
    Object.assign(w.ball, source.ball, { contact: [...source.ball.contact] })
    w.floor = null
    const player = w.players[this.side]
    const trial: Trial = { score: Number.NEGATIVE_INFINITY, contact: -1, firstSwing: -1, bestSwing: -1 }
    let sweetGap = Number.POSITIVE_INFINITY
    for (let frame = 0; frame < frames; frame++) {
      const command = this.input(plan, frame)
      w.step(this.side === 0 ? [command, idle] : [idle, command])
      const hit = w.events.find(event => playsHit(event.kind))
      if (scout && !player.grounded && (!hit || hit.side === this.side)) {
        const zone = attackZone(player, w.ball)
        if (zone.inside) {
          if (trial.firstSwing < 0) trial.firstSwing = frame
          const gap = Math.abs(zone.forward - physics.sweetForward) + Math.abs(zone.up - physics.sweetUp)
          if (gap < sweetGap) {
            sweetGap = gap
            trial.bestSwing = frame
          }
        }
      }
      if (hit) {
        if (hit.side === this.side) {
          trial.score = this.rateShot(w.ball, source.players[this.rivalSide], frame)
          trial.contact = frame
        }
        break
      }
      if (w.floor !== null) break
    }
    return trial
  }

  private rateShot(ball: Ball, rival: Player, frame: number) {
    const path = predict(ball, 2.6)
    const landing = path.landing
    const timeCost = frame * physics.step * .4
    if (!landing || (landing.x - FIELD.center) * sign(this.side) < 0) return -2 - timeCost

    // Score by how much ground the opponent needs to cover before a legal return.
    const projectedRival = rival.x + rival.vx * .15
    const reach = physics.playerWidth / 2 + ball.radius
    let margin = Math.abs(landing.x - projectedRival) - reach
    for (const sample of path.points) {
      const minHeight = sample.t > .24 ? 344 : rival.y - physics.playerHeight - ball.radius
      if ((sample.x - FIELD.center) * sign(this.side) <= 0 || sample.y < minHeight) continue
      const travel = physics.moveSpeed * Math.max(0, sample.t - .13)
      margin = Math.min(margin, Math.abs(sample.x - projectedRival) - reach - travel)
    }
    return 5 + clamp(margin / 82, -3, 4) + (ball.kind === 'perfect' ? .85 : ball.kind === 'smash' ? .3 : 0) - timeCost
  }
}
