import { expect, test } from '@playwright/test'
import { deck, load } from '../helpers'

test('sans les comptes, rien n’y mène et le serveur n’est jamais appelé', async ({ page }) => {
  const calls: string[] = []
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/api')) calls.push(request.url())
  })
  await load(page, { level: 'expert' }, deck.slice(0, 1), { review: true })
  await expect(page.getByRole('button', { name: /compte/i })).toHaveCount(0)

  await page.goto('/stats')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('h1')).toHaveText('France')

  await page.locator('input').fill('Paris')
  await page.locator('input').press('Enter')
  await page.locator('input').press('Enter')
  await expect(page).toHaveURL(/\/bilan$/)
  await expect(page.getByRole('button', { name: /sauvegarder|compte/i })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /statistiques/i })).toHaveCount(0)
  expect(calls).toEqual([])
})
