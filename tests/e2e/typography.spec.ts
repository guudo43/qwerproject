import { expect, test, type Locator, type Page } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'
import type { Game } from '../../src/core/Game'

test.use({ locale: 'ko-KR' })

const action = (page: Page, name: string) => page.locator(`[data-do="${name}"]`).last()

async function expectTextToFit(locator: Locator, singleLine = false) {
  await expect(locator).toBeVisible()
  const { lines, fits } = await locator.evaluate(element => {
    const text = document.createRange()
    text.selectNodeContents(element)
    const bounds = element.getBoundingClientRect()
    const fragments = Array.from(text.getClientRects()).filter(rect => rect.width > 0)
    return {
      lines: new Set(fragments.map(rect => Math.round(rect.top))).size,
      fits: fragments.length > 0 && fragments.every(rect =>
        rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1),
    }
  })
  expect(fits).toBe(true)
  if (singleLine) expect(lines).toBe(1)
}

test('Korean titles and labels fit the menu, pause, and result layouts', async ({ page }, testInfo) => {
  const capture = testInfo.project.name === 'chromium'
  if (capture) await mkdir('docs/screenshots', { recursive: true })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
  await expectTextToFit(action(page, 'ai').locator('.menu-text strong'), true)
  await action(page, 'ai').click()
  await expectTextToFit(page.getByRole('heading', { name: 'AI 대전' }), true)
  await expectTextToFit(action(page, 'level:master').locator('strong'), true)
  await action(page, 'back').click()

  await action(page, 'settings').click()
  await expectTextToFit(page.getByRole('heading', { name: '설정', exact: true }), true)
  await expectTextToFit(page.locator('.setting-row').filter({ hasText: '터치 버튼 투명도' }).locator('span'))
  await page.locator('[data-setting="target"]').selectOption('5')
  await action(page, 'back').click()
  await action(page, 'local').click()
  await expectTextToFit(page.getByRole('heading', { name: '선수 선택' }), true)
  await action(page, 'arenas').click()
  await expectTextToFit(page.getByRole('heading', { name: '코트 선택' }), true)
  await action(page, 'start').click()
  await skipOpening(page)
  await page.keyboard.press('Escape')

  const pauseTitle = page.getByRole('heading', { name: '일시 정지' })
  for (const viewport of [{ width: 320, height: 700 }, { width: 844, height: 390 }, { width: 1366, height: 768 }]) {
    await page.setViewportSize(viewport)
    await expectTextToFit(pauseTitle, true)
    await expect(action(page, 'resume')).toBeInViewport()
    await expect(action(page, 'menu')).toBeInViewport()
  }
  if (capture) await page.locator('.pause-card').screenshot({ path: 'docs/screenshots/08-pause-ko.png', animations: 'disabled' })
  await action(page, 'resume').click()
  await page.evaluate(() => {
    const { __rally: game } = window as unknown as { __rally: Game }
    for (let i = 0; i < 120 * 150 && game.state.screen === 'game'; i++) game.tick()
  })

  await page.setViewportSize({ width: 320, height: 700 })
  await expectTextToFit(page.getByRole('heading', { name: / 승리$/ }), true)
  await expectTextToFit(page.getByText('퍼펙트 스매시', { exact: true }), true)
  await expect(action(page, 'rematch')).toBeInViewport()
  await expect(action(page, 'menu')).toBeInViewport()
  if (capture) await page.screenshot({ path: 'docs/screenshots/09-result-ko-mobile.png', animations: 'disabled' })
})
