import { expect, test } from '@playwright/test'
import { choose, deck, load, saved } from '../helpers'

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

  test('une erreur ne touche pas au clavier du téléphone', async ({ page }) => {
    await load(page)
    const field = page.getByRole('combobox')
    const submit = page.getByRole('button', { name: 'Valider la réponse' })

    // Clavier fermé : ni la liste ni le bouton ne l’ouvrent.
    await page.getByRole('option').first().tap()
    await expect.poll(async () => (await saved(page)).mistakes).toBe(1)
    await expect(field).not.toBeFocused()
    await submit.tap()
    await expect.poll(async () => (await saved(page)).mistakes).toBe(2)
    await expect(field).not.toBeFocused()

    // Clavier ouvert : il le reste, et la saisie est prête à être remplacée.
    await page.getByRole('button', { name: 'Passer la question' }).tap()
    await expect(page.locator('h1')).toHaveText('Italie')
    await field.tap()
    await field.fill('Lima')
    await submit.tap()
    await expect.poll(async () => (await saved(page)).mistakes).toBe(1)
    await expect(field).toBeFocused()
    await page.keyboard.type('Paris')
    await expect(field).toHaveValue('Paris')
  })

  test('appuyer plusieurs fois au même endroit ne passe pas la question', async ({ page }) => {
    await load(page)
    const box = (await page.getByRole('button', { name: 'Un indice' }).boundingBox())!
    // Deux indices, la réponse, puis plus rien.
    for (let i = 0; i < 6; i++)
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    await expect(page.locator('.game')).toHaveAttribute('data-phase', 'revealed')
    await expect(page.locator('h1')).toHaveText('France')
    expect((await saved(page)).results).toHaveLength(1)

    // Le bouton de validation disparaît au lieu de servir à continuer.
    await expect(page.locator('.submit-icon')).toHaveCount(0)
    await page.getByRole('button', { name: 'Suivant' }).tap()
    await expect(page.locator('h1')).toHaveText('Italie')
    await expect(page.locator('.submit-icon')).toBeVisible()
  })

  test('le globe et les boutons ne se touchent pas', async ({ page }) => {
    await load(page)
    const box = async (selector: string) => (await page.locator(selector).boundingBox())!
    for (const [width, height] of [
      [360, 740],
      [412, 800],
      [430, 932],
    ]) {
      await page.setViewportSize({ width, height })
      const [controls, globe, instruction] = await Promise.all(
        ['.controls', '.globe', '.instruction'].map(box),
      )
      expect(globe.y - controls.y - controls.height).toBeGreaterThanOrEqual(12)
      expect(instruction.y - globe.y - globe.height).toBeGreaterThanOrEqual(6)
      const [back, reveal, skip] = await Promise.all(
        ['.question-nav:first-child', '.reveal', '.question-nav:last-child'].map(box),
      )
      expect(reveal.x - back.x - back.width).toBeGreaterThanOrEqual(8)
      expect(skip.x - reveal.x - reveal.width).toBeGreaterThanOrEqual(8)
    }
  })
})
