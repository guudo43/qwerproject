import { describe, expect, it } from 'vitest'
import { World } from '../src/physics/World'
import { FIELD, idle, physics } from '../src/physics/PhysicsConfig'
import { FixedClock } from '../src/core/GameLoop'
describe('120 Hz court', () => {
  it('falls with gravity and scores a single contact', () => {
    const w = new World()
    w.launch(180, 240, 0, 0)
    for (let i = 0; i < 60; i++) w.step([idle, idle])
    expect(w.ball.y).toBeCloseTo(353.44, 0)
    let floors = 0
    for (let i = 0; i < 240; i++) {
      w.step([idle, idle])
      floors += Number(w.events.some(e => e.kind === 'floor'))
    }
    expect(floors).toBe(1)
  })
  it('reflects from a wall, the side of the net and its top', () => {
    const w = new World()
    for (const [x, y, vx, vy, axis, direction] of [[90, 340, -1500, 0, 'vx', 1], [601, 492, 1500, 0, 'vx', -1], [640, 385, 0, 1500, 'vy', -1]] as const) {
      w.launch(x, y, vx, vy)
      w.step([idle, idle])
      expect(w.ball[axis] * direction).toBeGreaterThan(0)
    }
  })
  it('receives a maximum-speed ball once and keeps athletes in their own court', () => {
    const w = new World()
    w.launch(250, 506, 1500, 0)
    let hits = 0
    for (let i = 0; i < 200; i++) {
      w.step([{ ...idle, move: 1 }, { ...idle, move: -1 }])
      hits += Number(w.events.some(e => e.kind === 'receive' && e.side === 0))
    }
    expect(hits).toBe(1)
    expect(w.players[0].x).toBeLessThan(600)
    expect(w.players[1].x).toBeGreaterThan(680)
  })
  it('has a repeatable jump and identical outcomes at three display rates', () => {
    const results = [60, 120, 144].map(fps => {
      const clock = new FixedClock()
      const w = new World()
      let steps = 0, peak = FIELD.floor as number
      for (let i = 0; i < fps * 2; i++) clock.update(1 / fps, () => {
        w.step([{ ...idle, jump: steps++ === 0 }, idle], physics.step, false)
        peak = Math.min(peak, w.players[0].y)
      })
      expect(steps).toBe(240)
      expect(FIELD.floor - peak).toBeCloseTo(146, -1)
      return peak
    })
    expect(new Set(results).size).toBe(1)
  })
})
