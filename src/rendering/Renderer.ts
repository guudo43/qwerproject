import { mix, poseOf } from '../animation/Pose'
import { poseServe } from '../animation/ServePose'
import { type World, playerBox } from '../physics/World'
import { clamp, FIELD, physics } from '../physics/PhysicsConfig'
import { predict } from '../physics/Trajectory'
import { type Match } from '../gameplay/Match'
import { type AIController } from '../gameplay/AIController'
import { type Settings } from '../core/Settings'
import { Effects } from '../effects/Effects'
import { courtThumbnail, paintCourtDetails, paintNet } from './Courts'
import { ellipse, gradient, line, shape, surface } from './Brush'
import { paintAthlete } from './Athletes'
import { OpeningScene } from './OpeningScene'

type Prediction = ReturnType<typeof predict>
export class Renderer {
  readonly effects = new Effects()
  private readonly c: CanvasRenderingContext2D
  private readonly ball = surface(108, 108)
  private trailTick = 0
  private forecast?: Prediction
  private forecastTime = 0
  private arena = -1
  private canvasWidth = 0
  private canvasHeight = 0
  private opening?: OpeningScene
  private freezePose?: [ReturnType<typeof poseOf>, ReturnType<typeof poseOf>]
  constructor(private readonly canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d', { desynchronized: true })!
    const {ctx: c} = this.ball
    c.scale(2, 2); c.translate(27, 27)
    ellipse(c, 0, 0, 22, 22, gradient(c, -22, 22, ['#fffbe2','#ffe8a0','#e9ad64']), '#192a45', 2.65)
    c.save()
    c.clip(new Path2D('M0 -21 A21 21 0 1 1 0 21 A21 21 0 1 1 0 -21'))
    shape(c, 'M-23 -1 Q-15 8 1 4 Q8 11 9 22 L-7 24 Q-8 15 -24 12 Z', gradient(c, 0, 24, ['#36bbb5','#2b6394']), '#1d4565', 1.6)
    shape(c, 'M-10 -23 Q-1 -13 1 4 Q8 4 12 -3 Q4 -11 6 -22 Z', gradient(c, -23, 7, ['#ffe79f','#edab5f']), '#415371', 1.45)
    shape(c, 'M12 -3 Q14 -11 22 -15 Q27 -8 23 2 Q16 1 9 12 Q6 8 1 4 Q8 3 12 -3 Z', '#43bfb7', '#254d6d', 1.4)
    line(c, 'M-19 -5 Q-14 -16 -4 -18', '#fffce6', 2)
    c.restore()
  }
  private resize(quality: number) {
    const cap = [1, 1.5, 2][quality]
    const dpr = Math.min(window.devicePixelRatio || 1, cap)
    const width = Math.max(320, Math.round(this.canvas.clientWidth * dpr))
    const height = Math.round(width * 720 / 1280)
    if (this.canvasWidth !== width || this.canvasHeight !== height) {
      this.canvas.width = this.canvasWidth = width
      this.canvas.height = this.canvasHeight = height
    }
  }
  drawOpening(arena: number, roster: [number, number], elapsed: number, quality: number, reduced: boolean) {
    this.resize(quality)
    this.opening ??= new OpeningScene()
    this.c.setTransform(this.canvasWidth / 1280, 0, 0, this.canvasHeight / 720, 0, 0)
    this.opening.draw(this.c, arena, roster, elapsed, reduced)
  }
  draw(world: World, roster: [number, number], arena: number, alpha: number, dt: number, time: number, settings: Settings,
    match?: Match, showPath = false, debug = false, ai?: AIController, practice = false) {
    this.resize(settings.graphics)
    if (this.arena !== arena) {
      this.canvas.parentElement!.style.backgroundImage = `url(${courtThumbnail(arena)})`
      this.arena = arena
    }
    const c = this.c, fx = this.effects, b = world.ball
    c.setTransform(this.canvasWidth / 1280, 0, 0, this.canvasHeight / 720, 0, 0)
    c.clearRect(0, 0, 1280, 720)
    c.save()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (fx.shake && settings.shake && !reduced) {
      const amplitude = Math.min(3, fx.shake * 9.3) * (settings.shake === 1 ? .5 : 1)
      c.translate(Math.sin(time * 182) * amplitude, Math.cos(time * 173) * amplitude * .6)
    }
    const cheer = match?.phase === 'point' && settings.particles
      ? clamp(Math.min((physics.pointDelay - match.time) * 11, match.time * 4), 0, 1) * (settings.particles === 2 ? 1 : .65) : 0
    paintCourtDetails(c, arena, time, cheer, reduced ? 0 : time)
    if (showPath || debug) {
      this.forecastTime -= dt
      if (!this.forecast || this.forecastTime <= 0) { this.forecast = predict(b, 3.25); this.forecastTime = .085 }
      for (const s of this.forecast.points) ellipse(c, s.x, s.y, 3, 3, '#f8ffe5a8')
      if (this.forecast.landing) {
        ellipse(c, this.forecast.landing.x, FIELD.floor, 22, 6, '#7cf5e5a0', '#f4fff4', 1.3)
        line(c, `M${this.forecast.landing.x} ${FIELD.floor-25} v20`, '#f4ffe1', 2)
      }
    }
    paintNet(c, fx.net)
    this.trailTick -= dt
    const dust = this.trailTick <= 0
    if (dust) this.trailTick = .055
    const visiblePlayers = match?.phase === 'finished' ? [] : practice ? world.players.slice(0, 1) : world.players
    const poses: [ReturnType<typeof poseOf>, ReturnType<typeof poseOf>] = [poseOf(world.players[0], b, alpha, time, 'neutral'), poseOf(world.players[1], b, alpha, time, 'neutral')]
    const serve = match && poseServe(match, poses[match.server], alpha, roster[match.server])
    if (fx.freeze && !this.freezePose) {
      this.freezePose = [poseOf(world.players[0], b, 1, time, 'neutral'), poseOf(world.players[1], b, 1, time, 'neutral')]
    } else if (!fx.freeze) this.freezePose = undefined
    for (const p of visiblePlayers) {
      const reaction = match?.phase === 'finished' ? match.winner === p.side ? 'win' : 'defeat'
        : match?.phase === 'point' ? match.pointBy === p.side ? 'point' : 'lost' : 'neutral'
      const servePose = match?.server === p.side ? serve?.player : undefined
      const pose = this.freezePose?.[p.side] ?? servePose ?? (reaction === 'neutral' ? poses[p.side] : poseOf(p, b, alpha, time, reaction))
      const lift = FIELD.floor - (servePose?.y ?? p.y)
      ellipse(c, pose.x, FIELD.floor + 4, 38 - lift * .07, 8 - lift * .02, '#1625415f')
      if (p.dive > physics.diveRecovery && settings.particles) {
        c.save(); c.globalAlpha = .16; paintAthlete(c, roster[p.side], { ...pose, x: pose.x - p.diveDirection * 28 }); c.restore()
      }
      if (p.action === 'hit' && p.pose > .085 && settings.particles) {
        const d = p.side === 0 ? 1 : -1
        line(c, `M${pose.x - d * 18} ${pose.y - 95} q${d*59} -32 ${d*83} 24`, p.struck && b.kind === 'perfect' ? '#fff5a8b0' : '#a3fff5a0', 4)
      }
      if (dust && p.grounded && Math.abs(p.vx) > 180 && settings.particles && settings.graphics) {
        fx.burst(pose.x - Math.sign(p.vx) * 22, FIELD.floor - 3, 2, '#ffe4b1', 47, -2.0)
      }
      paintAthlete(c, roster[p.side], pose)
      if (debug) {
        const box = playerBox(p)
        c.strokeStyle = '#9afff0'; c.lineWidth = 1
        c.strokeRect(box.left, box.top, box.right - box.left, box.bottom - box.top)
        const d = p.side === 0 ? 1 : -1
        c.strokeStyle = p.swing >= physics.windup && p.swing < physics.windup + physics.active ? '#ffbc51' : '#f9978190'
        c.strokeRect(p.x + d * (d === 1 ? -physics.attackBack : physics.attackReach), p.y - physics.playerHeight * physics.attackHeight - physics.attackAbove, physics.attackBack + physics.attackReach, physics.attackAbove + physics.attackBelow)
      }
    }
    if (debug && ai) {
      line(c, `M${ai.target} 450 V560`, '#fcff82', 2)
      if (ai.landing) ellipse(c, ai.landing.x, FIELD.floor, 15, 4, '#ffb878', '#fff')
    }
    const servedBall = serve?.ball
    const { x, y, a } = fx.ball(servedBall?.x ?? mix(b.px, b.x, alpha), servedBall?.y ?? mix(b.py, b.y, alpha),
      servedBall?.angle ?? mix(b.previousAngle, b.angle, alpha))
    if (match?.phase !== 'finished') {
      const height = FIELD.floor - y
      ellipse(c, x, FIELD.floor + 1, Math.max(9,22 - height * .03), Math.max(2,6 - height * .008), '#1829435c')
    }
    if (settings.particles && fx.streak > 0) {
      const width = b.kind === 'perfect' ? 6 : 3
      for (let i = 1; i <= (settings.particles === 2 ? 6 : 3); i++) {
        c.globalAlpha = .29 * (1 - i / 7) * Math.min(1, fx.streak * 6)
        ellipse(c, x - b.vx * i * .014, y - b.vy * i * .014, Math.max(width, 19 - i * 2), Math.max(2, 17 - i * 2), b.kind === 'perfect' ? '#fff5a3' : '#8fffee')
      }
      c.globalAlpha = 1
    }
    if (match?.phase !== 'finished') {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      c.scale(1 + fx.impact * .9, 1 - fx.impact * .85)
      c.drawImage(this.ball.canvas, -27, -27, 54, 54)
      c.restore()
    }
    fx.paint(c)
    if (match?.phase === 'finished') {
      const side = match.winner ?? 0
      const pose = poseOf(world.players[side], b, 1, time, 'win')
      paintAthlete(c, roster[side], { ...pose, x: 1020, y: 538 + (pose.y - world.players[side].y) * 1.65, size: 2.65, face: -1 })
    }
    c.restore()
    fx.update(dt)
  }
}
