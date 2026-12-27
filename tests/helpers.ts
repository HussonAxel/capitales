import { expect, type Page } from '@playwright/test'
import { defaults, startGame, type Game, type Settings } from '../src/game/quiz'

export const deck = ['FR', 'IT', 'BE', 'DE', 'PT', 'GB', 'GN', 'LK', 'BR', 'CI']

export async function load(
  page: Page,
  settings: Partial<Settings> = {},
  ids = deck,
  patch: Partial<Game> = {},
) {
  const game = { ...startGame({ ...defaults, ...settings }), deck: ids, ...patch }
  await page.addInitScript((game) => {
    if (!localStorage.getItem('meridien:game:v1'))
      localStorage.setItem('meridien:game:v1', JSON.stringify(game))
  }, game)
  await page.goto('/')
  await expect(page.locator('input')).toBeVisible()
}

export async function saved(page: Page): Promise<Game> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('meridien:game:v1')!))
}

export async function choose(page: Page, title: string, value: string) {
  await page.getByRole('button', { name: new RegExp(`^${title},`) }).click()
  await page.getByRole('menuitemradio', { name: new RegExp(`^${value}`) }).click()
}
