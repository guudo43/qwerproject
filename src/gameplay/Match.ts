import { FIELD, physics, sign, type Command, type Side } from '../physics/PhysicsConfig'
import { World, type WorldEvent } from '../physics/World'
import { opposite, wins, type Target } from './Rules'
export type Phase = 'countdown' | 'serve' | 'rally' | 'point' | 'finished'
type MatchSignal = 'point' | 'start' | 'end' | 'let' | 'toss'
export type MatchEvent = WorldEvent | { kind: MatchSignal; side?: Side; x: number; y: number }
export class Match {
  readonly world = new World()
  score = [0, 0]
  sets = [0, 0]
  phase: Phase = 'countdown'
  time = 2.6
  elapsed = 0
  rallyTime = 0
  stillTime = 0
  touches = 0
  longest = 0
  smashes = [0, 0]
  perfect = [0, 0]
  saves = [0, 0]
  server: Side = 0
  serveWindupLeft: number | null = null
  winner: Side | null = null
  pointBy: Side | null = null
  nextSet = false
  events: MatchEvent[] = []
  constructor(readonly target: Target, readonly bestOfThree = false) {
    this.world.reset(0)
  }
  private signal(kind: MatchSignal, side?: Side) {
    this.events.push({ kind, side, x: this.world.ball.x, y: kind === 'point' ? FIELD.floor : this.world.ball.y })
  }
  private prepare() {
    this.world.reset(this.server)
    this.phase = 'serve'
    this.serveWindupLeft = null
    this.time = physics.serveDelay
    this.touches = this.rallyTime = this.stillTime = 0
  }
  private award(side: Side) {
    this.score[side]++
    this.pointBy = this.server = side
    this.signal('point', side)
    if (wins(this.score[side], this.score[opposite(side)], this.target)) {
      this.sets[side]++
      if (!this.bestOfThree || this.sets[side] === 2) this.winner = side
      else this.nextSet = true
    }
    this.phase = 'point'
    this.time = physics.pointDelay
  }
  step(commands: readonly [Command, Command], dt = physics.step) {
    this.events.length = 0
    if (this.phase === 'finished') return
    this.time -= dt
    if (this.phase === 'countdown') {
      if (this.time <= 0) { this.prepare(); this.signal('start') }
      return
    }
    this.elapsed += dt
    if (this.phase === 'point') {
      if (this.time > 0) return
      if (this.winner !== null) {
        this.phase = 'finished'
        this.signal('end', this.winner)
        return
      }
      if (this.nextSet) { this.score = [0, 0]; this.nextSet = false }
      this.prepare()
      return
    }
    if (this.phase === 'serve') {
      if (this.serveWindupLeft === null) {
        if (this.time > physics.serveWindup && !commands[this.server].attack) return
        this.serveWindupLeft = physics.serveWindup
        this.signal('toss', this.server)
        return
      }
      this.serveWindupLeft -= dt
      if (this.serveWindupLeft > 1e-9) return
      this.serveWindupLeft = null
      const x = this.world.players[this.server].x
      this.world.launch(x, physics.serveY, sign(this.server) * physics.serveSpeed, -physics.serveLift)
      this.world.ball.last = this.server
      this.world.ball.spin = sign(this.server) * 8
      this.touches = 1
      this.events.push({ kind: 'serve', side: this.server, x, y: physics.serveY })
      this.phase = 'rally'
      return
    }
    this.world.step(commands, dt)
    this.rallyTime += dt
    const b = this.world.ball
    this.stillTime = Math.hypot(b.vx, b.vy) < 27 ? this.stillTime + dt : 0
    for (const event of this.world.events) {
      this.events.push(event)
      const { side, kind } = event
      if (side === undefined) continue
      if (kind === 'floor') this.award(opposite(side))
      if (kind === 'smash' || kind === 'perfect') this.smashes[side]++
      if (kind === 'perfect') this.perfect[side]++
      if (kind === 'dive') this.saves[side]++
      if (kind === 'receive' || kind === 'smash' || kind === 'perfect' || kind === 'feint' || kind === 'dive') this.touches++
    }
    this.longest = Math.max(this.longest, this.touches)
    if (this.phase === 'rally' && (this.rallyTime > physics.rallyLimit || this.stillTime > 1.5 || !Number.isFinite(b.x + b.y + b.vx + b.vy))) {
      this.prepare()
      this.signal('let')
    }
  }
}
