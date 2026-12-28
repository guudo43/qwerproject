import { expect, test } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'
import type { Game } from '../../src/core/Game'

test.use({ locale: 'ko-KR' })

test('each opening reveals both selected characters and names before the countdown', async ({ page }, testInfo) => {
  test.setTimeout(65000)
  const venues = ['SUNSET BAY', 'NEON ARENA', 'SKY GARDEN']
  const capture = testInfo.project.name === 'chromium'
  const action = (name: string) => page.locator(`[data-do="${name}"]`).last()
  const opening = page.locator('.opening')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  if (capture) await mkdir('docs/screenshots', { recursive: true })
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args: Parameters<AudioBufferSourceNode['start']>) {
      if ((this.buffer?.duration ?? 0) > 2.2) {
        const html = document.documentElement
        html.dataset.introAudioCount = String(Number(html.dataset.introAudioCount ?? 0) + 1)
      }
      return start.apply(this, args)
    }
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)

  for (const [index, venue] of venues.entries()) {
    await action('local').click()
    await action('athlete:0:2').click()
    await action('athlete:1:3').click()
    await action('arenas').click()
    await action(`arena:${index}`).click()
    await page.locator('[data-player-name="0"]').fill('재현')
    await page.locator('[data-player-name="1"]').fill('Ari & <팀>')
    await action('start').click()
    await expect(opening).toHaveAttribute('data-shot', 'venue')
    await expect(opening.getByRole('heading', { name: venue })).toBeVisible()
    await expect(page.locator('.scoreboard')).toBeHidden()
    await expect(page.locator('html')).toHaveAttribute('data-intro-audio-count', String(index + 1))

    if (capture) {
      await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('.opening-title')!).opacity) > .96, undefined, { timeout: 3500 })
      await page.screenshot({ path: `docs/screenshots/opening-${index + 1}.jpg`, quality: 91 })
    }
    await expect(opening.locator('.nameplate bdi')).toHaveText(['재현', 'Ari & <팀>'])
    await expect(opening.locator('.nameplate span')).toHaveText(['PIP', 'BUMO'])
    await expect(opening.locator('.nameplate bdi *')).toHaveCount(0)
    await expect(opening.locator('.face-off')).toBeVisible()
    expect(await page.evaluate(() => (window as unknown as { __rally: Game }).__rally.state.match?.time)).toBe(2.6)
    await expect(opening).toBeHidden()
    await expect(page.locator('.scoreboard')).toBeVisible()
    await expect(page.locator('.score-name')).toHaveText(['재현', 'Ari & <팀>'])
    if (index < 2) {
      await page.keyboard.press('Escape')
      await action('menu').click()
    }
  }
  expect(errors).toEqual([])
})

test('Neon Arena point lights are animated inside the stands', async ({ page }, testInfo) => {
  await page.goto('/')
  for (const action of ['local', 'arenas', 'arena:1', 'start']) {
    await page.locator(`[data-do="${action}"]`).last().click()
  }
  await skipOpening(page)
  const bands = await page.evaluate(async () => {
    const { __rally: game } = window as unknown as { __rally: Game }
    const match = game.state.match!
    match.phase = 'rally'
    match.world.launch(1110, 537, 0, 240)
    game.tick()
    match.time = .65
    const canvas = document.querySelector<HTMLCanvasElement>('canvas.court')!
    const context = canvas.getContext('2d')!
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    const region = (y: number) => context.getImageData(0, Math.floor(y * canvas.height / 720),
      Math.floor(canvas.width / 6), Math.floor(35 * canvas.height / 720)).data
    await frame()
    await frame()
    const first = region(349)
    await frame()
    await frame()
    const second = region(349)
    const floor = region(434)
    const lit = (pixels: Uint8ClampedArray) => pixels.some((channel, index) => index % 4 === 3 && channel > 110)
    return { phase: match.phase, stands: lit(first) || lit(second), moves: first.some((channel, index) => channel !== second[index]), floor: lit(floor) }
  })
  expect(bands).toEqual({ phase: 'point', stands: true, moves: true, floor: false })
  if (testInfo.project.name === 'chromium') {
    await mkdir('docs/screenshots', { recursive: true })
    await page.screenshot({ path: 'docs/screenshots/neon-point-crowd.jpg', quality: 91 })
  }
})
