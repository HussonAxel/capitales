import { expect, test } from '@playwright/test'
import { choose, deck, load } from '../helpers'

test.describe('tactile', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('saisie difficile et rotation du téléphone', async ({ page }) => {
    await load(page)
    await choose(page, 'Difficulté', 'Difficile')
    const field = page.getByRole('textbox')
    await field.tap()
    await page.setViewportSize({ width: 390, height: 428 })
    await field.fill('pa')
    await expect(page.getByRole('listitem').filter({ hasText: /^Pa.{3}$/ })).toBeVisible()
    await field.fill('Paris')
    await page.getByRole('button', { name: 'Valider la réponse' }).tap()
    await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(page.getByRole('progressbar')).toBeInViewport()
    await expect(page.locator('h1')).toHaveText('Italie')
    await expect(field).toBeInViewport()
    await expect(page.locator('.reveal')).toBeInViewport()
  })

  test('les noms longs et le clavier ne cachent pas les contrôles', async ({ page }) => {
    await load(page, {}, ['CD', ...deck.slice(0, 9)])
    await expect(page.locator('h1')).toHaveText('République démocratique du Congo')
    for (const [width, height] of [
      [320, 568],
      [375, 812],
      [390, 450],
      [430, 932],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height })
      await page.locator('input').fill('Sri Jayawardenepura Kotte')
      await expect(page.getByRole('button', { name: 'Valider la réponse' })).toBeInViewport()
      await expect(page.getByRole('progressbar')).toBeInViewport()
      await expect(page.locator('.controls .picker-trigger').last()).toBeInViewport()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      ).toBeTruthy()
    }
    await page.setViewportSize({ width: 375, height: 812 })
    await page.locator('input').fill('Kin')
    await page.getByRole('option', { name: 'Kinshasa' }).tap()
    await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  })
})
