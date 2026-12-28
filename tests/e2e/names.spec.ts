import { expect, test, type Page } from '@playwright/test'
import { skipOpening } from './skip-opening'
import { mkdir } from 'node:fs/promises'
import type { Game } from '../../src/core/Game'

test.use({ locale: 'ko-KR' })

const action = (page: Page, name: string) => page.locator(`[data-do="${name}"]`).last()

async function winNextPoint(page: Page, side: 0 | 1) {
  await page.evaluate(winner => {
    const { __rally: game } = window as unknown as { __rally: Game }
    const match = game.state.match!
    match.phase = 'rally'
    match.score[winner] = match.target - 1
    match.world.launch(winner === 0 ? 1160 : 120, 537, 0, 240)
    for (let i = 0; i < 150 && game.state.screen === 'game'; i++) game.tick()
  }, side)
}

test('names reset after each match while the finished result keeps its winner', async ({ page }, testInfo) => {
  const capture = testInfo.project.name === 'chromium'
  if (capture) await mkdir('docs/screenshots', { recursive: true })
  await page.goto('/')
  await action(page, 'local').click()
  await action(page, 'arenas').click()
  const localNames = [page.getByRole('textbox', { name: '플레이어 1' }), page.getByRole('textbox', { name: '플레이어 2' })]
  await expect(localNames[0]).toHaveValue('')
  await expect(localNames[1]).toHaveValue('')
  await localNames[0].fill(' 민지 ')
  await localNames[1].fill(' 태오 & <팀> ')

  await page.reload()
  await action(page, 'local').click()
  await action(page, 'arenas').click()
  await expect(localNames[0]).toHaveValue(' 민지 ')
  await expect(localNames[1]).toHaveValue(' 태오 & <팀> ')
  if (capture) await page.screenshot({ path: 'docs/screenshots/10-player-names-ko.png', animations: 'disabled' })
  await action(page, 'start').click()
  await skipOpening(page)
  await expect(page.locator('.score-name')).toHaveText(['민지', '태오 & <팀>'])
  await winNextPoint(page, 1)
  const result = page.locator('.result-card h1')
  await expect(result).toHaveText('태오 & <팀> 승리')
  await expect(result.locator('bdi').locator('*')).toHaveCount(0)
  await action(page, 'result-arenas').click()
  await expect(localNames[0]).toHaveValue('')
  await expect(localNames[1]).toHaveValue('')
  await action(page, 'back').click()
  await expect(result).toHaveText('태오 & <팀> 승리')
  await action(page, 'rematch').click()
  await expect(page.locator('.score-name')).toHaveText(['플레이어 1', '플레이어 2'])
  await winNextPoint(page, 1)
  await expect(result).toHaveText('플레이어 2 승리')

  await page.reload()
  await action(page, 'local').click()
  await action(page, 'arenas').click()
  await expect(localNames[0]).toHaveValue('')
  await expect(localNames[1]).toHaveValue('')
  await action(page, 'back').click()
  await action(page, 'back').click()
  await action(page, 'ai').click()
  await action(page, 'characters').click()
  await action(page, 'arenas').click()
  await expect(localNames[1]).toHaveCount(0)
  await localNames[0].fill('민지')
  await action(page, 'start').click()
  await skipOpening(page)
  await winNextPoint(page, 0)
  await expect(result).toHaveText('민지 승리')
  await action(page, 'rematch').click()
  await expect(page.locator('.score-name')).toHaveText(['플레이어 1', '컴퓨터'])
  await winNextPoint(page, 1)
  await expect(result).toHaveText('컴퓨터 승리')
})
