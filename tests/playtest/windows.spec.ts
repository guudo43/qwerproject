import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

const file = pathToFileURL(resolve(process.env.RALLY_PLAYTEST_HTML || 'playtest/windows/RALLY RUSH.html')).href
const action = (page: Page, name: string) => page.locator(`[data-do="${name}"]`).last()

async function athleteCenters(page: Page) {
  return page.locator('canvas.court').evaluate(element => {
    const canvas = element as HTMLCanvasElement
    const ctx = canvas.getContext('2d')!
    const scale = canvas.width / 1280
    const { data, width } = ctx.getImageData(0, Math.floor(501 * scale), canvas.width, Math.floor(48 * scale))
    const totals = [0, 0]
    const counts = [0, 0]
    for (let pixel = 0; pixel < data.length / 4; pixel += 3) {
      const x = (pixel % width) / scale
      if (data[pixel * 4 + 3] < 200 || Math.abs(x - 640) < 80) continue
      const side = x < 640 ? 0 : 1
      totals[side] += x
      counts[side]++
    }
    return totals.map((total, side) => total / counts[side])
  })
}

test('the packaged HTML plays offline from a file URL', async ({ page }) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('request', request => {
    if (/^https?:/.test(request.url())) external.push(request.url())
  })

  await page.goto(file)
  await expect(page.getByRole('heading', { name: 'RALLY RUSH' })).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  expect(await page.locator('.hero-art').evaluate(el => getComputedStyle(el).backgroundImage)).toContain('data:image/webp;base64,')
  const font = await page.evaluate(async () => (await document.fonts.load('italic 900 32px "Barlow Condensed"')).map(face => face.status))
  expect(font).toEqual(['loaded'])

  await action(page, 'settings').click()
  await page.locator('[data-setting="target"]').selectOption('5')
  await page.reload()
  await action(page, 'settings').click()
  await expect(page.locator('[data-setting="target"]')).toHaveValue('5')
  await action(page, 'back').click()

  await action(page, 'ai').click()
  await action(page, 'level:master').click()
  await action(page, 'characters').click()
  await action(page, 'arenas').click()
  await action(page, 'start').click()
  await expect(page.getByRole('heading', { name: 'SUNSET BAY' })).toBeVisible()
  await expect(page.locator('.score-mid')).toHaveText('P1 SERVE', { timeout: 15000 })
  await page.keyboard.press('KeyF')
  await expect(page.locator('.score-mid')).toHaveText('SUNSET BAY')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'PAUSED' })).toBeVisible()
  await action(page, 'language').click()
  const koreanTitle = page.getByRole('heading', { name: '일시 정지' })
  await expect(koreanTitle).toBeVisible()
  expect(await koreanTitle.evaluate(element => {
    const text = document.createRange()
    text.selectNodeContents(element)
    return text.getClientRects().length === 1 && element.scrollWidth <= element.clientWidth + 1
  })).toBe(true)
  await action(page, 'language').click()
  await action(page, 'resume').click()
  await expect(page.locator('main')).toHaveAttribute('data-screen', 'game')
  await page.keyboard.press('Escape')
  await action(page, 'menu').click()

  await action(page, 'local').click()
  const firstRoster = page.getByRole('region', { name: 'Player 1', exact: true })
  const secondRoster = page.getByRole('region', { name: 'Player 2', exact: true })
  await firstRoster.getByRole('button', { name: 'PIP' }).click()
  await secondRoster.getByRole('button', { name: 'BUMO' }).click()
  await expect(firstRoster.getByRole('button', { name: 'PIP' })).toHaveAttribute('aria-pressed', 'true')
  await expect(secondRoster.getByRole('button', { name: 'BUMO' })).toHaveAttribute('aria-pressed', 'true')
  await action(page, 'arenas').click()
  await action(page, 'arena:1').click()
  await page.getByRole('textbox', { name: 'Player 1', exact: true }).fill('Mina')
  await page.getByRole('textbox', { name: 'Player 2', exact: true }).fill('Jay')
  await action(page, 'start').click()
  await expect(page.getByRole('heading', { name: 'NEON ARENA' })).toBeVisible()
  await action(page, 'skip-opening').click()
  await expect(page.locator('.score-name')).toHaveText(['Mina', 'Jay'])
  await expect(page.locator('.score-mid')).toHaveText('P1 SERVE')
  const [left, right] = await athleteCenters(page)
  expect(left).toBeLessThan(360)
  expect(right).toBeGreaterThan(920)
  await page.keyboard.press('KeyF')
  await expect(page.locator('.score-mid')).toHaveText('NEON ARENA')
  await page.keyboard.down('KeyD')
  await page.keyboard.down('ArrowRight')
  try {
    await expect.poll(async () => {
      const [first, second] = await athleteCenters(page)
      return first > left + 18 && second > right + 18
    }).toBe(true)
  } finally {
    await page.keyboard.up('ArrowRight')
    await page.keyboard.up('KeyD')
  }
  await page.keyboard.press('Escape')
  await action(page, 'menu').click()

  await action(page, 'practice').click()
  await action(page, 'characters').click()
  await action(page, 'arenas').click()
  await action(page, 'start').click()
  await action(page, 'launch').click()
  await page.locator('[data-practice="tutorial"]').check()
  await expect(page.locator('.lesson')).toContainText('Move')
  await page.keyboard.down('KeyD')
  await expect(page.locator('.lesson')).toContainText('Jump')
  await page.keyboard.up('KeyD')
  expect(errors).toEqual([])
  expect(external).toEqual([])
})
