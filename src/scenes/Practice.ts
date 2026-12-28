import { World, type WorldEvent } from '../physics/World'
import { type Command, idle, physics } from '../physics/PhysicsConfig'

export const drills = ['free', 'receive', 'jump', 'smash', 'dive', 'feint'] as const
export type Drill = typeof drills[number]
export interface Launch { x: number; y: number; vx: number; vy: number }
export const presets: Record<Drill, Launch> = {
  free: { x: 824, y: 286, vx: -485, vy: -165 },
  receive: { x: 743, y: 258, vx: -460, vy: -47 },
  jump: { x: 414, y: 299, vx: -110, vy: -108 },
  smash: { x: 419, y: 238, vx: -105, vy: 31 },
  dive: { x: 579, y: 420, vx: -145, vy: -55 },
  feint: { x: 431, y: 239, vx: -126, vy: 20 },
}
export const lesson = [
  { event: 'move', en: 'Move left or right.', ko: '왼쪽이나 오른쪽으로 이동하세요.' },
  { event: 'jump', en: 'Jump from the sand.', ko: '바닥에서 점프하세요.' },
  { event: 'receive', en: 'Get under the ball for a receive.', ko: '공 아래로 이동해 리시브하세요.' },
  { event: 'smash', en: 'Jump and attack as the ball approaches.', ko: '공이 다가올 때 점프하고 공격하세요.' },
  { event: 'dive', en: 'Move and attack on the ground to dive.', ko: '지상에서 이동 중 공격을 눌러 다이빙하세요.' },
  { event: 'feint', en: 'Hold Aim Low and attack in the air.', ko: '공중에서 낮게 조준하며 공격하세요.' },
] as const

export class Practice {
  readonly world = new World()
  readonly launch: Launch
  path = true
  tutorial = false
  stage = 0
  count = 0
  elapsed = 0
  private delay = 0
  private nextLessonIn = 0
  private savedLaunch?: Launch
  constructor(readonly drill: Drill) {
    this.world.solo = true
    this.launch = { ...presets[drill] }
    this.fire()
  }
  fire() {
    const { x, y, vx, vy } = this.launch
    this.world.launch(x, y, vx, vy)
    this.delay = 0
  }
  setTutorial(enabled: boolean) {
    if (enabled === this.tutorial) return
    this.tutorial = enabled
    this.nextLessonIn = 0
    if (enabled) {
      this.savedLaunch = { ...this.launch }
      this.stage = 0
      Object.assign(this.launch, presets.free)
    } else {
      Object.assign(this.launch, this.savedLaunch)
      this.savedLaunch = undefined
    }
    this.world.reset(0)
    this.fire()
  }
  step(command: Command, dt = physics.step): WorldEvent[] {
    this.elapsed += dt
    if (this.nextLessonIn > 0) {
      this.nextLessonIn -= dt
      if (this.nextLessonIn <= 0) {
        this.stage++
        const next = lesson[this.stage]?.event
        if (next && next !== 'move') {
          Object.assign(this.launch, presets[next])
          this.world.reset(0)
          this.fire()
        }
      }
    }
    if (this.world.floor !== null) {
      this.delay += dt
      if (this.delay > .8) this.fire()
    }
    this.world.step([command, idle], dt)
    this.count += this.world.events.filter(e => e.side === 0 && (e.kind === 'receive' || e.kind === 'smash' || e.kind === 'perfect' || e.kind === 'feint' || e.kind === 'dive')).length
    const current = lesson[this.stage]?.event
    if (this.tutorial && current && this.nextLessonIn <= 0 && ((current === 'move' && command.move !== 0) ||
        this.world.events.some(e => e.side === 0 && (e.kind === current || (current === 'smash' && e.kind === 'perfect') || (current === 'dive' && e.kind === 'dash'))))) {
      this.nextLessonIn = current === 'move' ? .15 : .34
    }
    return this.world.events
  }
}
