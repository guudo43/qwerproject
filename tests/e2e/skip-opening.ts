import { type Page } from '@playwright/test'

export function skipOpening(page: Page) {
  return page.locator('main[data-screen="opening"] [data-do="skip-opening"]')
    .evaluateAll(buttons => buttons.filter(button => button instanceof HTMLButtonElement).forEach(button => button.click()))
}
