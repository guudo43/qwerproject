import { expect, test } from 'vitest'
import { poseOf } from '../src/animation/Pose'
import { poseServe } from '../src/animation/ServePose'
import { Match } from '../src/gameplay/Match'
import { type Command, idle, physics, sign } from '../src/physics/PhysicsConfig'
import { World } from '../src/physics/World'

test.each([0, 1] as const)('serve %i makes contact once and keeps the original launch and flight', side => {
  const match = new Match(7)
  match.server = side
  match.step([idle, idle], 2.61)
  const player = match.world.players[side]
  const held = match.world.ball
  const stance = poseOf(player, held, 1, 0, 'neutral')
  const grips = [[63, -28], [40, -65], [60, -25], [63, -28]] as const
  for (const [athlete, grip] of grips.entries()) {
    const ready = poseServe(match, stance, 1, athlete)!
    expect(ready.player.serveHand).toEqual(grip)
    expect(ready.ball?.x).toBeCloseTo(player.x + sign(side) * grip[0])
    expect(ready.ball?.y).toBeCloseTo(player.y + grip[1] - 17)
  }
  const commands: [Command, Command] = [idle, idle]
  commands[1 - side] = { ...idle, attack: true }
  match.step(commands)
  expect(match.serveWindupLeft).toBeNull()
  commands[side] = { ...idle, attack: true }
  match.step(commands)
  expect(match.events.map(event => event.kind)).toEqual(['toss'])
  for (let frame = 1; frame < 42; frame++) match.step(commands)
  expect(match.phase).toBe('serve')
  expect(match.world.ball).toBe(held)

  for (const athlete of grips.keys()) {
    const contact = poseServe(match, stance, 1, athlete)!
    expect(contact.ball?.x).toBeCloseTo(player.x)
    expect(contact.ball?.y).toBeCloseTo(391)
    expect(contact.player.y + contact.player.serveHand![1]).toBeCloseTo(athlete === 1 ? 408 : 402)
  }

  match.step([idle, idle])
  expect(match.phase).toBe('rally')
  expect(match.events.map(event => event.kind)).toEqual(['serve'])
  expect(match.touches).toBe(1)

  const legacy = new World()
  legacy.reset(side)
  legacy.launch(player.x, 391, sign(side) * 465, -700)
  legacy.ball.last = side
  legacy.ball.spin = sign(side) * 8
  for (let frame = 0; frame < 95; frame++) {
    expect(match.world.ball).toEqual(legacy.ball)
    match.step([idle, idle], physics.step)
    legacy.step([idle, idle], physics.step)
  }
})
