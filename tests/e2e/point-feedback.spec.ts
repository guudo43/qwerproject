import { expect, test, type Page } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'
import type { Game } from '../../src/core/Game'

test.use({ locale: 'ko-KR' })

const action = (page: Page, name: string) => page.locator(`[data-do="${name}"]`).last()

async function score(page: Page, side: 0 | 1) {
  await page.evaluate(winner => {
    const { __rally: game } = window as unknown as { __rally: Game }
    const match = game.state.match!
    match.phase = 'rally'
    match.world.launch(winner === 0 ? 1120 : 160, 537, 0, 240)
    game.tick()
  }, side)
}

test('points animate on the scoring side and keep a plain-text callout with reduced motion', async ({ page }, testInfo) => {
  await page.clock.install({ time: new Date('2026-12-01T00:00:00Z') })
  await page.goto('/')
  await action(page, 'local').click()
  await action(page, 'arenas').click()
  await page.getByRole('textbox', { name: '플레이어 2', exact: true }).fill('태오 & <팀>')
  await action(page, 'start').click()
  await skipOpening(page)
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000))

  await score(page, 0)
  await page.clock.runFor(170)
  const banner = page.locator('.point-callout')
  const scoringSide = page.locator('.score-side.earned-point')
  await expect(banner.locator('.point-label')).toHaveText('득점')
  await expect(banner.locator('.point-name')).toHaveText('플레이어 1')
  await expect(banner).toHaveCSS('border-top-width', '0px')
  await expect(banner).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(banner).toHaveCSS('animation-name', 'point-callout-in')
  await expect(scoringSide).toHaveClass(/side-0/)
  await expect(scoringSide.locator('strong')).toHaveText('1')
  await expect(scoringSide.locator('strong')).toHaveCSS('animation-name', 'point-digit-pop')

  if (testInfo.project.name === 'chromium') {
    await mkdir('docs/screenshots', { recursive: true })
    await banner.evaluate(element => {
      for (const animation of element.getAnimations()) {
        animation.pause()
        animation.currentTime = 200
      }
    })
    await page.screenshot({ path: 'docs/screenshots/12-point-ko.png' })
  }

  await page.clock.runFor(780)
  await expect(banner).toHaveCount(0)
  await expect(scoringSide).toHaveCount(0)
  await expect(page.locator('.score-mid')).toHaveText('P1 서브')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await score(page, 1)
  await page.clock.runFor(170)
  await expect(banner.locator('.point-name')).toHaveText('태오 & <팀>')
  await expect(banner.locator('.point-name > *')).toHaveCount(0)
  await expect(banner).toHaveCSS('animation-name', 'none')
  await expect(scoringSide).toHaveClass(/side-1/)
  await expect(scoringSide.locator('strong')).toHaveCSS('animation-name', 'none')
})
