import { expect, test } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'

test.use({ locale: 'ko-KR', colorScheme: 'light' })

test('both local rosters are displayed together and can be selected independently', async ({ page }, testInfo) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.locator('[data-do="local"]').click()
  const first = page.getByRole('region', { name: '플레이어 1' })
  const second = page.getByRole('region', { name: '플레이어 2' })
  const pip = first.getByRole('button', { name: 'PIP', exact: true })
  const bumo = second.getByRole('button', { name: 'BUMO', exact: true })

  await pip.click()
  await bumo.click()
  await expect(pip).toHaveAttribute('aria-pressed', 'true')
  await expect(bumo).toHaveAttribute('aria-pressed', 'true')
  for (const viewport of [{ width: 1366, height: 768 }, { width: 844, height: 390 }, { width: 320, height: 700 }]) {
    await page.setViewportSize(viewport)
    await expect(pip).toBeInViewport()
    await expect(bumo).toBeInViewport()
    const firstBox = (await first.boundingBox())!
    const secondBox = (await second.boundingBox())!
    expect(firstBox.x + firstBox.width).toBeLessThan(secondBox.x)
    expect(firstBox.y).toBeCloseTo(secondBox.y, 0)
    if (testInfo.project.name === 'chromium' && viewport.width === 1366) {
      await mkdir('docs/screenshots', { recursive: true })
      await page.screenshot({ path: 'docs/screenshots/11-dual-roster-ko.png', animations: 'disabled' })
    }
  }

  await first.getByRole('button', { name: 'BOLT', exact: true }).click()
  await expect(pip).toHaveAttribute('aria-pressed', 'false')
  await expect(bumo).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-do="arenas"]').click()
  await page.locator('[data-do="start"]').click()
  await skipOpening(page)
  await expect(page.locator('.score-side.side-0').getByRole('img', { name: 'BOLT' })).toBeVisible()
  await expect(page.locator('.score-side.side-1').getByRole('img', { name: 'BUMO' })).toBeVisible()
})
