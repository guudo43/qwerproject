import { describe, expect, it } from 'vitest'
import { Player } from '../src/entities/Player'
import { Ball } from '../src/entities/Ball'
import { strike } from '../src/gameplay/Attack'
import { World } from '../src/physics/World'
import { FIELD, idle, physics } from '../src/physics/PhysicsConfig'

function attacker(side: 0 | 1 = 0) {
  const p = new Player(side)
  p.x = side === 0 ? 460 : 820
  p.y = 433
  p.grounded = false
  p.swing = physics.windup + physics.active / 2
  return p
}
describe('attack timing and court boundaries', () => {
  it('awards a deterministic perfect only in the sweet spot and consumes the swing', () => {
    const p = attacker()
    const b = new Ball(p.x + physics.sweetForward, p.y - physics.playerHeight * physics.attackHeight - physics.sweetUp)
    expect(strike(p, b, idle)).toBe('perfect')
    expect(b.vx).toBeGreaterThan(1200)
    expect(strike(p, b, idle)).toBeUndefined()
  })
  it('hits perfect when an incoming ball first enters range near the middle of a real swing', () => {
    const w = new World()
    const p = w.players[0]
    p.x = 460
    p.y = 450
    p.grounded = false
    p.swing = .041
    w.launch(p.x + 94, 350, -300, 0)
    let perfect = 0
    for (let i = 0; i < 15; i++) {
      w.step([idle, idle])
      perfect += w.events.filter(event => event.kind === 'perfect').length
    }
    expect(perfect).toBe(1)
  })
  it('respects windup, recovery, aerial reach and the net side', () => {
    const p = attacker(1)
    const b = new Ball(p.x - 36, 350)
    p.swing = physics.windup / 2
    expect(strike(p, b, idle)).toBeUndefined()
    p.swing = physics.windup + physics.active + .025
    expect(strike(p, b, idle)).toBeUndefined()
    p.swing = .07
    b.x = 420
    expect(strike(p, b, idle)).toBeUndefined()
    p.x = 684
    b.x = 609
    expect(strike(p, b, idle)).toBeUndefined()
  })
  it('feints only above the net and sends the ordinary low contact upward', () => {
    const p = attacker()
    const high = new Ball(p.x + 45, 350)
    expect(strike(p, high, { ...idle, low: true })).toBe('feint')
    expect(high.vx).toBeLessThan(600)
    p.struck = false
    p.y = 505
    p.swing = physics.windup + .008
    const low = new Ball(p.x + 48, 438)
    expect(strike(p, low, { ...idle, low: true })).toBe('smash')
    expect(low.vy).toBeLessThan(0)
  })
  it('uses a buffered jump near landing and applies dive recovery at the center boundary', () => {
    const w = new World()
    const player = w.players[0]
    player.grounded = false
    player.y = FIELD.floor - 3
    player.vy = 200
    w.step([{ ...idle, jump: true }, idle], physics.step, false)
    w.step([idle, idle], physics.step, false)
    w.step([idle, idle], physics.step, false)
    expect(player.vy).toBeLessThan(0)
    for (let i = 0; i < 150; i++) w.step([idle, idle], physics.step, false)
    player.x = 560
    w.step([{ ...idle, move: 1, attack: true }, idle], physics.step, false)
    let count = 0
    for (let i = 0; i < 38; i++) {
      w.step([{ ...idle, move: 1, attack: i < 10 }, idle], physics.step, false)
      count += w.events.filter(event => event.kind === 'dash').length
      expect(player.x).toBeLessThan(600)
    }
    expect(count).toBe(0)
    expect(player.dive).toBeGreaterThan(0)
  })
})
