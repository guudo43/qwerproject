import { clamp, FIELD, physics } from './PhysicsConfig'
import { net } from '../entities/Net'
import { type Ball } from '../entities/Ball'
export interface Rect { left: number; right: number; top: number; bottom: number }
export function circleRect(x: number, y: number, radius: number, box: Rect) {
  const dx = x - clamp(x, box.left, box.right)
  const dy = y - clamp(y, box.top, box.bottom)
  const d2 = dx * dx + dy * dy
  if (d2 >= radius * radius) return
  if (d2 > 0) {
    const d = Math.sqrt(d2)
    return { nx: dx / d, ny: dy / d, depth: radius - d }
  }
  const distances = [x - box.left, box.right - x, y - box.top, box.bottom - y]
  const depth = Math.min(...distances)
  const face = distances.indexOf(depth)
  return { nx: face === 0 ? -1 : face === 1 ? 1 : 0, ny: face === 2 ? -1 : face === 3 ? 1 : 0, depth: radius + depth }
}
export function boundSpeed(ball: Ball) {
  const speed = Math.hypot(ball.vx, ball.vy)
  if (speed > physics.maxBallSpeed) {
    ball.vx *= physics.maxBallSpeed / speed
    ball.vy *= physics.maxBallSpeed / speed
  }
}
export function advanceBall(b: Ball, dt: number, onNet?: () => void) {
  b.vx += b.ax * dt
  b.vy += b.ay * dt
  boundSpeed(b)
  b.x += b.vx * dt
  b.y += b.vy * dt
  const l = FIELD.wall + b.radius
  const r = FIELD.width - l
  if (b.x < l || b.x > r) {
    b.x = clamp(b.x, l, r)
    if ((b.x === l && b.vx < 0) || (b.x === r && b.vx > 0)) b.vx *= -physics.wallBounce
  }
  if (b.y < FIELD.ceiling + b.radius) {
    b.y = FIELD.ceiling + b.radius
    if (b.vy < 0) b.vy *= -physics.wallBounce
  }
  const contact = circleRect(b.x, b.y, b.radius, net)
  if (contact) {
    const { nx, ny, depth } = contact
    b.x += nx * (depth + physics.separationSlop)
    b.y += ny * (depth + physics.separationSlop)
    const speed = b.vx * nx + b.vy * ny
    if (speed < 0) {
      b.vx -= (1 + physics.netBounce) * speed * nx
      b.vy -= (1 + physics.netBounce) * speed * ny
      if (speed < -40) onNet?.()
    }
  }
}
export const substeps = (dt: number) => Math.ceil(physics.maxBallSpeed * dt / physics.substepDistance)
