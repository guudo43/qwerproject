import { test, expect, type Page } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'
import type { Game } from '../../src/core/Game'
type TestWindow = Window & { __rally: Game }

function action(page: Page, name: string) { return page.locator(`[data-do="${name}"]`).last() }

async function start(page: Page, mode: 'ai' | 'local' | 'practice') {
  await action(page, mode).click()
  if (mode === 'ai') { await action(page, 'level:master').click(); await action(page, 'characters').click() }
  if (mode === 'practice') { await action(page, 'drill:smash').click(); await action(page, 'characters').click() }
  await action(page, 'athlete:0:2').click()
  if (mode !== 'practice') await action(page, 'athlete:1:3').click()
  await action(page, 'arenas').click()
  await action(page, 'arena:1').click()
  await action(page, 'start').click()
  if (mode !== 'practice') await skipOpening(page)
  await expect(page.locator('main')).toHaveAttribute('data-screen','game')
}

async function forceClockSteps(page: Page, ticks: number) {
  return page.evaluate(async count => {
    const game = (window as unknown as TestWindow).__rally
    for (let n = 0; n < count && game.state.screen === 'game'; n++) game.tick()
    return game.state.match?.phase
  }, ticks)
}

test.beforeEach(async ({ page }) => { await page.goto('/'); await expect(page.getByRole('heading', { name: 'RALLY RUSH' })).toBeVisible() })

test('settings validate duplicate keys, persist and restore', async ({ page }) => {
  await action(page, 'settings').click()
  await page.locator('[data-setting="target"]').selectOption('5')
  await page.locator('[data-setting="sets"]').check()
  await action(page, 'bind:0:jump').click()
  await page.keyboard.press('KeyA')
  await expect(page.getByRole('status', { name: '' }).last()).toContainText('already assigned')
  await page.keyboard.press('KeyG')
  await expect(action(page, 'bind:0:jump')).toHaveText('G')
  await page.reload()
  await action(page, 'settings').click()
  await expect(page.locator('[data-setting="target"]')).toHaveValue('5')
  await expect(page.locator('[data-setting="sets"]')).toBeChecked()
  await page.locator('[data-setting="language"]').selectOption('ko')
  await expect(page.getByRole('heading', { name: '설정' })).toBeVisible()
  await action(page, 'defaults').click()
  await expect(page.locator('[data-setting="target"]')).toHaveValue('7')
  await expect(action(page, 'bind:0:jump')).toHaveText('W')
  await page.evaluate(() => localStorage.setItem('rally-rush.settings.v1', '{incomplete'))
  await page.reload()
  await action(page, 'settings').click()
  await expect(page.locator('[data-setting="target"]')).toHaveValue('7')
  await expect(action(page, 'bind:0:jump')).toHaveText('W')
})

test('Master returns an opening serve and the match survives pause and backgrounding', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await start(page, 'ai')
  await expect(page.locator('.score-side.side-0').getByRole('img', { name: 'PIP' })).toBeVisible()
  await expect(page.locator('.score-side.side-0 .score-name')).toHaveText('Player 1')
  await expect(page.locator('.score-side.side-1').getByRole('img', { name: 'BUMO' })).toBeVisible()
  await expect(page.locator('.score-side.side-1 .score-name')).toHaveText('CPU')
  await forceClockSteps(page, 315)
  await expect(page.locator('.score-mid')).toContainText('P1 SERVE')
  if (testInfo.project.name === 'chromium') await page.keyboard.press('KeyF')
  else await page.getByRole('button', { name: 'Attack', exact: true }).tap()
  await expect(page.locator('.score-mid')).toHaveText('NEON ARENA')
  const masterReturned = await page.evaluate(() => {
    const game = (window as unknown as TestWindow).__rally
    const match = game.state.match!
    for (let i = 0; i < 240 && match.phase === 'rally'; i++) {
      if (match.world.ball.last === 1 && match.touches > 1) return true
      game.tick()
    }
    return false
  })
  expect(masterReturned).toBe(true)
  for (let n = 0; n < 3; n++) {
    await page.getByRole('button', { name: 'Pause', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'PAUSED', exact: true })).toBeVisible()
    await action(page, 'resume').click()
  }
  await page.evaluate(() => {
    const original = Object.getOwnPropertyDescriptor(document, 'hidden')
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    if (original) Object.defineProperty(document, 'hidden', original)
    else Reflect.deleteProperty(document, 'hidden')
  })
  await expect(page.locator('main')).toHaveAttribute('data-screen','paused')
  await action(page, 'resume').click()
  await expect(page.locator('.court')).toBeVisible()
  expect(errors).toEqual([])
})

test('local match ends through real physics and can rematch or change selections', async ({ page }) => {
  await action(page, 'settings').click()
  await page.locator('[data-setting="target"]').selectOption('5')
  await action(page, 'back').click()
  await start(page, 'local')
  await forceClockSteps(page, 315)
  await expect(page.locator('.score-mid')).toHaveText('P1 SERVE')
  await page.keyboard.press('KeyF')
  await expect(page.locator('.score-mid')).toHaveText('NEON ARENA')
  await page.keyboard.down('KeyD')
  await page.keyboard.down('ArrowRight')
  await forceClockSteps(page, 30)
  const positions = await page.evaluate(async () => {
    const game = (window as unknown as TestWindow).__rally
    return game.state.match!.world.players.map((p: { x: number }) => p.x)
  })
  expect(positions[0]).toBeGreaterThan(350)
  expect(positions[1]).toBeGreaterThan(1010)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.up('KeyD')
  expect(await forceClockSteps(page, 120 * 150)).toBe('finished')
  await expect(page.locator('.result-card h1')).toHaveText(/^Player [12] wins$/)
  await expect(page.locator('.event-banner')).toBeEmpty()
  await expect(page.locator('.result-card dl')).toContainText('Perfect smashes')
  await action(page, 'result-arenas').click()
  await action(page, 'arena:2').click()
  await action(page, 'back').click()
  await action(page, 'result-characters').click()
  await action(page, 'back').click()
  await action(page, 'rematch').click()
  await expect(page.locator('.score-side.side-0 strong')).toHaveText('0')
})

test('practice launcher, trajectory and action-based tutorial', async ({ page }) => {
  await start(page, 'practice')
  await expect(page.locator('[data-practice="path"]')).toBeChecked()
  await page.locator('[data-practice="path"]').uncheck()
  await page.locator('[data-practice="tutorial"]').check()
  await expect(page.locator('.lesson')).toContainText('Move')
  await page.keyboard.down('KeyD')
  await expect(page.locator('.lesson')).toContainText('Jump')
  await page.keyboard.up('KeyD')
  await page.keyboard.press('KeyW')
  await expect(page.locator('.lesson')).toContainText('receive')
  await page.locator('[data-practice="tutorial"]').uncheck()
  await page.locator('.practice-tools summary').click()
  await page.locator('[data-launch="vx"]').fill('-550')
  await action(page, 'launch').click()
  expect(await page.evaluate(async () => {
    const game = (window as unknown as TestWindow).__rally
    return game.state.training!.world.ball.vx
  })).toBe(-550)
  await expect(page.locator('main')).toHaveAttribute('data-screen','game')
})

test('real simultaneous touch, partial release and cancellation', async ({ page, context, browserName }, testInfo) => {
  test.skip(browserName !== 'chromium' || testInfo.project.name !== 'chromium-mobile', 'CDP supplies real multi-contact input in Chromium mobile.')
  await page.clock.install()
  await start(page, 'practice')
  const cdp = await context.newCDPSession(page)
  const toolbar = await page.locator('.practice-bar').boundingBox()
  const button = async (selector: string, id: number) => {
    const box = await page.locator(`[data-touch="${selector}"]`).boundingBox()
    expect(box!.y + box!.height).toBeLessThanOrEqual(toolbar!.y + 1)
    return { x: Math.round(box!.x + box!.width / 2), y: Math.round(box!.y + box!.height / 2), id }
  }
  await page.locator('.touch-controls').evaluate(element => {
    element.addEventListener('pointerdown', event => {
      const target = event.target
      if (target instanceof HTMLElement) target.dataset.qaPointerId = String((event as PointerEvent).pointerId)
    })
  })
  const right = await button('right',1), jump = await button('jump',2), attack = await button('attack',3)
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [right,jump,attack] })
  await expect(page.locator('.touch-button.pressed')).toHaveCount(3)
  const p = await page.evaluate(async () => {
    const game = (window as unknown as TestWindow).__rally
    for (let i = 0; i < 8; i++) game.tick()
    return { x: game.state.training!.world.players[0].x, y: game.state.training!.world.players[0].y, swing: game.state.training!.world.players[0].swing }
  })
  expect(p.x).toBeGreaterThan(310)
  expect(p.y).toBeLessThan(560)
  expect(p.swing).toBeGreaterThanOrEqual(0)
  await page.locator('[data-touch="jump"]').evaluate(element => {
    const button = element as HTMLElement
    button.dispatchEvent(new PointerEvent('pointerup', { pointerId: Number(button.dataset.qaPointerId), bubbles: true }))
  })
  await expect(page.locator('[data-touch="right"]')).toHaveClass(/pressed/)
  await expect(page.locator('[data-touch="jump"]')).not.toHaveClass(/pressed/)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
  await expect(page.locator('.touch-button.pressed')).toHaveCount(0)
  await page.clock.resume()
  await mkdir('docs/screenshots', { recursive: true })
  await page.screenshot({ path: 'docs/screenshots/07-touch-practice.png', animations: 'disabled' })
})

test('viewport sweep and visual captures', async ({ page }, testInfo) => {
  const capture = testInfo.project.name === 'chromium'
  if (capture) await mkdir('docs/screenshots', { recursive: true })
  await page.evaluate(() => document.fonts.ready)
  if (capture) await page.screenshot({ path: 'docs/screenshots/01-main.png', animations: 'disabled' })
  await action(page, 'settings').click()
  if (capture) await page.screenshot({ path: 'docs/screenshots/02-settings.png', animations: 'disabled' })
  await page.locator('[data-setting="target"]').selectOption('5')
  await action(page, 'back').click()
  await action(page, 'local').click()
  if (capture) await page.screenshot({ path: 'docs/screenshots/03-athletes.png', animations: 'disabled' })
  await action(page, 'arenas').click()
  if (capture) await page.screenshot({ path: 'docs/screenshots/04-courts.png', animations: 'disabled' })
  await action(page, 'start').click()
  await skipOpening(page)
  await forceClockSteps(page, 120 * 4 + 140)
  if (capture) await page.screenshot({ path: 'docs/screenshots/05-match.png', animations: 'disabled' })
  for (const [width,height] of [[1920,1080],[1366,768],[1024,768],[1180,820],[844,390],[390,844]]) {
    await page.setViewportSize({ width, height })
    const field = await page.locator('canvas.court').boundingBox()
    expect(field!.x).toBeGreaterThanOrEqual(-1)
    expect(field!.y + field!.height).toBeLessThanOrEqual(height + 1)
    expect(field!.width / field!.height).toBeCloseTo(16/9, 2)
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await forceClockSteps(page, 120 * 150)
  await expect(page.locator('.result-card')).toBeVisible()
  if (capture) await page.screenshot({ path: 'docs/screenshots/06-result.png', animations: 'disabled' })
})
