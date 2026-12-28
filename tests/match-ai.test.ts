import { describe, expect, it } from 'vitest'
import { Match } from '../src/gameplay/Match'
import { AIController, type Difficulty } from '../src/gameplay/AIController'
import { wins } from '../src/gameplay/Rules'
import { predict } from '../src/physics/Trajectory'
import { FIELD, idle, physics } from '../src/physics/PhysicsConfig'
import { World } from '../src/physics/World'

describe('match and predicted opponent', () => {
  it('applies deuce and target-relative caps', () => {
    expect(wins(7, 6, 7)).toBe(false)
    expect(wins(8, 6, 7)).toBe(true)
    expect(wins(11, 10, 7)).toBe(true)
    expect(wins(15, 14, 15)).toBe(false)
    expect(wins(19, 18, 15)).toBe(true)
  })
  it('ends two sets and does not count a point twice', () => {
    const match = new Match(5, true)
    for (let point = 0; point < 10; point++) {
      match.phase = 'rally'
      match.world.launch(1140, 537, 0, 350)
      match.step([idle, idle])
      expect(match.events.filter(event => event.kind === 'point').length).toBe(1)
      for (let n = 0; n < 110; n++) match.step([idle, idle])
    }
    expect(match.winner).toBe(0)
    expect(match.sets).toEqual([2, 0])
    expect(match.phase).toBe('finished')
  })
  it('re-serves a ball stalled on the net without awarding a point', () => {
    const match = new Match(7)
    match.phase = 'rally'
    match.world.launch(FIELD.center, FIELD.netTop - physics.radius, 0, 0)
    for (let n = 0; n < 360 && match.phase === 'rally'; n++) match.step([idle, idle])
    expect(match.phase).toBe('serve')
    expect(match.score).toEqual([0, 0])
    expect(match.events.map(event => event.kind)).toContain('let')
  })
  it('matches the real rebound and landing when no player intervenes', () => {
    const w = new World()
    w.launch(140, 390, -410, -480)
    const estimate = predict(w.ball)
    for (let i = 0; i < 400 && w.floor === null; i++) {
      w.players[0].x = 585
      w.step([idle, idle])
    }
    expect(w.floor).toBe(0)
    expect(w.ball.x).toBeCloseTo(estimate.landing!.x, 4)
  })
  it('keeps the live court unchanged while Master searches hypothetical inputs', () => {
    const match = new Match(7)
    match.phase = 'rally'
    match.world.launch(854, 325, 150, 175)
    const before = structuredClone(match.world)
    const master = new AIController('master')
    const command = master.command(match)
    expect(match.world).toEqual(before)
    expect([-1, 0, 1]).toContain(command.move)
    expect(master.landing?.x).toBeGreaterThan(FIELD.center)
  })
  const opponents: Array<[Difficulty, Difficulty, number, number]> = [
    ['master', 'easy', 100, 97], ['normal', 'easy', 20, 14],
    ['hard', 'normal', 20, 14], ['master', 'hard', 20, 19],
  ]
  for (const [stronger, weaker, runs, minimumWins] of opponents) {
    it(`runs ${runs} full ${stronger}/${weaker} matches with finite movement and difficulty separation`, { timeout: 40000 }, () => {
      let wins = 0, successfulAttacks = 0, perfectAttacks = 0, conceded = 0
      for (let seed = 1; seed <= runs; seed++) {
        const m = new Match(5)
        const favored = seed % 2 === 0 ? 0 : 1
        const a = new AIController(favored === 0 ? stronger : weaker, 0, seed * 1669)
        const b = new AIController(favored === 1 ? stronger : weaker, 1, seed * 971)
        for (let n = 0; n < 120 * 360 && m.phase !== 'finished'; n++) {
          m.step([a.command(m), b.command(m)])
          if (!Number.isFinite(m.world.ball.x + m.world.ball.y + m.world.ball.vx + m.world.ball.vy)) throw new Error('Non-finite state')
          if (Math.hypot(m.world.ball.vx, m.world.ball.vy) > physics.maxBallSpeed + .01) throw new Error('Excess speed')
        }
        expect(m.phase).toBe('finished')
        wins += Number(m.winner === favored)
        conceded += m.score[1 - favored]
        successfulAttacks += m.smashes[favored]
        perfectAttacks += m.perfect[favored]
      }
      expect(wins).toBeGreaterThan(minimumWins - 1)
      expect(successfulAttacks).toBeGreaterThan(runs)
      if (stronger === 'master') expect(perfectAttacks).toBeGreaterThan(10)
      if (stronger === 'master' && weaker === 'hard') {
        expect(conceded).toBeGreaterThan(0)
        expect(conceded).toBeLessThan(runs * 2)
      }
    })
  }
})
