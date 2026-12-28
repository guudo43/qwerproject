import { Ball } from '../entities/Ball'
import { advanceBall, substeps } from './Collision'
import { FIELD, physics } from './PhysicsConfig'
export interface Sample { x: number; y: number; t: number; vx: number; vy: number }
export function predict(source: Ball, horizon = 3.6) {
  const b = new Ball(source.x, source.y)
  b.vx = source.vx
  b.vy = source.vy
  b.ax = source.ax
  const points: Sample[] = []
  let cross: Sample | undefined
  let landing: Sample | undefined
  const count = substeps(physics.step)
  const sample = (t: number) => ({ x: b.x, y: b.y, t, vx: b.vx, vy: b.vy })
  for (let frame = 1; frame <= Math.ceil(horizon / physics.step); frame++) {
    for (let i = 1; i <= count; i++) {
      const before = b.x
      const t = (frame - 1 + i / count) * physics.step
      advanceBall(b, physics.step / count)
      if (!cross && (before - FIELD.center) * (b.x - FIELD.center) < 0) cross = sample(t)
      if (b.y >= FIELD.floor - b.radius) {
        landing = sample(t)
        points.push(landing)
        return { points, landing, cross }
      }
    }
    if (frame % 5 === 0) points.push(sample(frame * physics.step))
  }
  return { points, landing, cross }
}
