import { expect, test } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'
import type { Game } from '../../src/core/Game'

test.use({ locale: 'ko-KR' })

test('the selected court carries its artwork and palette through menus and matches', async ({ page }, testInfo) => {
  const venues = [
    { theme: 'sunset', name: 'SUNSET BAY', accent: 'rgb(255, 187, 135)' },
    { theme: 'neon', name: 'NEON ARENA', accent: 'rgb(214, 173, 255)' },
    { theme: 'garden', name: 'SKY GARDEN', accent: 'rgb(166, 235, 194)' },
  ]
  const capture = testInfo.project.name === 'chromium'
  const shell = page.locator('.app-shell')
  const backdrop = page.locator('.venue-art')
  const pause = page.getByRole('button', { name: '일시 정지', exact: true })
  const action = (name: string) => page.locator(`[data-do="${name}"]`).last()
  await page.goto('/')
  if (capture) await mkdir('docs/screenshots', { recursive: true })

  for (const [index, venue] of venues.entries()) {
    await action('local').click()
    await action('arenas').click()
    const card = action(`arena:${index}`)
    await card.click()
    await expect(shell).toHaveAttribute('data-venue', venue.theme)
    await expect(card).toHaveAttribute('aria-pressed', 'true')
    await expect(action('start')).toHaveCSS('background-color', venue.accent)
    const image = await card.locator('img').getAttribute('src')
    expect(await backdrop.evaluate(element => getComputedStyle(element).backgroundImage)).toContain(image)
    await action('start').click()
    await skipOpening(page)
    await expect(page.locator('.scoreboard')).toHaveCSS('border-top-color', venue.accent)
    await expect(backdrop).toBeHidden()
    await pause.focus()
    await page.evaluate(() => {
      const { __rally: game } = window as unknown as { __rally: Game }
      const match = game.state.match!
      match.phase = 'rally'
      match.world.launch(548, 256, 430, -40)
      game.tick()
    })
    await expect(page.locator('.score-mid')).toHaveText(venue.name)
    await expect(pause).toBeFocused()
    if (capture) {
      await pause.blur()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `docs/screenshots/venue-${venue.theme}.jpg`, quality: 91 })
    }
    await pause.click()
    await expect(action('resume')).toHaveCSS('background-color', venue.accent)
    await action('menu').click()
    await expect(shell).toHaveAttribute('data-venue', venue.theme)
    await expect(action('ai')).toHaveCSS('background-color', venue.accent)
  }
})
