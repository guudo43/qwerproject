import { describe, expect, it } from 'vitest'
import { idle, type Command } from '../src/physics/PhysicsConfig'
import { Practice, lesson, presets } from '../src/scenes/Practice'

const commandForStep = (stage: number, tick: number): Command => ({
  move: stage === 0 || stage === 4 ? 1 : 0,
  jump: (stage === 1 && tick === 3) || ((stage === 3 || stage === 5) && tick === 8),
  attack: (stage === 3 || stage === 4 || stage === 5) && tick === 38,
  low: stage === 5,
})

describe('practice progression', () => {
  it('completes all six lessons through physical inputs and preserves hit events', () => {
    const practice = new Practice('free')
    practice.setTutorial(true)
    const sounds: string[] = []
    for (let stage = 0; stage < lesson.length; stage++) {
      expect(practice.stage).toBe(stage)
      for (let tick = 0; tick < 180 && practice.stage === stage; tick++) {
        for (const event of practice.step(commandForStep(stage, tick))) {
          sounds.push(event.kind)
        }
      }
    }
    expect(practice.stage).toBe(lesson.length)
    expect(sounds).toContain('jump')
    expect(sounds).toContain('receive')
    expect(sounds.includes('smash') || sounds.includes('perfect')).toBe(true)
    expect(sounds).toContain('dive')
    expect(sounds).toContain('feint')
  })

  it('restores the chosen drill and custom launch after exiting the tutorial', () => {
    const practice = new Practice('smash')
    const launch = { ...presets.smash, vx: -550 }
    Object.assign(practice.launch, launch)
    practice.setTutorial(true)
    expect(practice.launch).toEqual(presets.free)
    practice.step({ ...idle, move: 1 })
    practice.setTutorial(false)
    expect(practice.launch).toEqual(launch)
    expect(practice.world.ball.vx).toBe(-550)
    for (let i = 0; i < 60; i++) practice.step(idle)
    expect(practice.stage).toBe(0)
  })
})
