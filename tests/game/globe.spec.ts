import { expect, test } from '@playwright/test'
import { choose, deck, load } from '../helpers'

test('rotation, zoom et carte agrandie sans réponse jusqu’à la correction', async ({ page }) => {
  await load(page, { level: 'hard' })
  const canvas = page.locator('.globe canvas')
  const box = (await canvas.boundingBox())!
  const snapshot = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const start = await snapshot()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.76, box.y + box.height * 0.62, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Recentrer le globe' })).toBeVisible()
  expect((await snapshot()) !== start).toBe(true)
  await canvas.press('Home')
  await expect.poll(async () => (await snapshot()) === start).toBe(true)
  await canvas.click()
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('France')
  await expect(modal).not.toContainText('Paris')
  await expect(modal).toContainText('Euro')
  await expect(modal).toContainText('douze fuseaux horaires')
  await expect(modal).toContainText('L’anecdote sur la capitale apparaîtra après ta réponse')
  await expect(modal.getByRole('combobox')).toHaveCount(0)
  await expect(modal).toContainText('48,85° N')
  await modal.getByRole('button', { name: 'Vue du monde' }).click()
  await expect(modal.getByRole('button', { name: 'Dézoomer' })).toBeDisabled()
  await modal.getByRole('button', { name: 'Zoomer', exact: true }).click()
  await expect(modal.getByRole('button', { name: 'Dézoomer' })).toBeEnabled()
  await page.keyboard.press('Escape')
  const field = page.locator('input')
  await expect(field).toBeFocused()
  await field.fill('Paris')
  await field.press('Enter')
  await page.getByRole('button', { name: 'Agrandir la carte' }).click()
  await expect(modal.locator('.atlas-city')).toHaveText('Paris')
  await expect(modal).toContainText('Ville Lumière')
  await modal.getByRole('button', { name: 'Belgique' }).click()
  await expect(modal.getByRole('heading', { name: 'Belgique' })).toBeVisible()
  await expect(modal.locator('.atlas-city')).toHaveText('Bruxelles')
  await modal.getByRole('combobox').selectOption('SG')
  await expect(modal.getByRole('heading', { name: 'Singapour' })).toBeVisible()
  await expect(modal).toContainText('103,85° E')
  await modal.getByRole('combobox').selectOption('UA')
  await expect(modal).toContainText('La Crimée et les autres régions annexées par la Russie')
  await modal.getByRole('button', { name: 'Retour à la question' }).click()
  await expect(modal.locator('.atlas-city')).toHaveText('Paris')
  await modal.getByRole('button', { name: 'Fermer' }).click()
  await expect(page.locator('h1')).toHaveText('France')
  await field.press('Enter')
  await expect(page.locator('h1')).toHaveText('Italie')
})

test('la fiche d’une nation donne son statut et garde sa note neutre', async ({ page }) => {
  await load(page, { target: 'country', level: 'hard' }, ['SCT', ...deck.slice(0, 9)])
  await expect(page.locator('h1')).toHaveText('Édimbourg')
  const expand = page.getByRole('button', { name: 'Agrandir la carte' })
  const modal = page.getByRole('dialog')
  await expand.click()
  await expect(modal).toContainText('Pays à trouver')
  await expect(modal).not.toContainText('Royaume-Uni')
  await page.keyboard.press('Escape')
  await page.locator('input').fill('ecosse')
  await page.locator('input').press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  await expand.click()
  await expect(modal.getByRole('heading', { name: 'Écosse' })).toBeVisible()
  await expect(modal).toContainText('Nation constitutive du Royaume-Uni')
  await expect(modal).toContainText('Frontière avec l’Angleterre')
  await modal.getByRole('combobox').selectOption('XK')
  await expect(modal).toContainText('Reconnu par une partie des États')
  await expect(modal).toContainText('Il n’est pas membre de l’ONU')
  await modal.getByRole('combobox').selectOption('GL')
  await expect(modal).toContainText('Insulaire')
})

test('le globe reste neutre en extra difficile et masque le pays en sens inverse', async ({
  page,
}) => {
  await load(page, { target: 'country', level: 'expert' })
  const expand = page.getByRole('button', { name: 'Agrandir la carte' })
  await expand.click()
  const modal = page.getByRole('dialog')
  await expect(modal).toContainText('Extra difficile')
  await expect(modal).not.toContainText('France')
  await expect(modal.locator('.coordinates')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await choose(page, 'Difficulté', 'Difficile')
  await expand.click()
  await expect(modal).toContainText('Paris')
  await expect(modal).not.toContainText('France')
  await expect(modal).not.toContainText('Monnaie')
  await expect(modal).toContainText('Hémisphère')
  await expect(modal).toContainText('Pays à trouver')
  await page.keyboard.press('Escape')
  await choose(page, 'Difficulté', 'Extra difficile')
  await page.getByRole('button', { name: 'Voir la réponse' }).click()
  await expand.click()
  await expect(modal.getByRole('heading', { name: 'France' })).toBeVisible()
  await expect(modal.locator('.atlas-city')).toHaveText('Paris')
})

test.describe('carte tactile', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 812 } })
  test('tourne le globe au doigt puis ouvre la carte sur petit écran', async ({ page }) => {
    await load(page, { level: 'easy' }, ['SG', ...deck.slice(0, 9)])
    const canvas = page.locator('.globe canvas')
    await expect(canvas).toBeVisible()
    const box = (await canvas.boundingBox())!
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const client = await page.context().newCDPSession(page)
    // Distinguer une rotation contrôlée d’un balayage inertiel en un seul instant.
    const now = Date.now() / 1000
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      timestamp: now - 0.45,
      touchPoints: [point],
    })
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      timestamp: now - 0.22,
      touchPoints: [{ ...point, x: point.x + 42 }],
    })
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      timestamp: now,
      touchPoints: [],
    })
    await expect(page.getByRole('button', { name: 'Recentrer le globe' })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.setViewportSize({ width: 320, height: 568 })
    await page.getByRole('button', { name: 'Agrandir la carte' }).tap()
    await expect(page.getByRole('dialog').locator('canvas')).toBeInViewport()
    await expect(page.locator('.atlas-city')).toHaveText('Capitale à trouver')
    await page.getByRole('button', { name: 'Fermer' }).tap()
    await page.getByRole('button', { name: 'Passer la question' }).tap()
    await expect(page.locator('h1')).toHaveText('France')
  })
})
