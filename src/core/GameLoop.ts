import { physics } from '../physics/PhysicsConfig'
export class FixedClock {
  private time = 0
  update(seconds: number, step: () => void) {
    this.time += Math.max(0, Math.min(seconds, .1))
    while (this.time + 1e-10 >= physics.step) {
      step()
      this.time = Math.max(0, this.time - physics.step)
    }
    return this.time / physics.step
  }
  reset() { this.time = 0 }
}
export class GameLoop {
  private readonly clock = new FixedClock()
  constructor(step: () => void, render: (alpha: number, seconds: number, fps: number, ms: number) => void) {
    let last = 0
    const frame = (now: number) => {
      const dt = last ? Math.max(0, Math.min((now - last) / 1000, .1)) : 0
      last = now
      if (document.hidden) this.clock.reset()
      else {
        const before = performance.now()
        const alpha = this.clock.update(dt, step)
        render(alpha, dt, dt > 0 ? Math.round(1 / dt) : 0, performance.now() - before)
      }
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
}
