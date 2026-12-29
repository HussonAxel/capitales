import { expect, test, type Page } from '@playwright/test'
import { placeById } from '../../src/data/places'
import { load, saved } from '../helpers'

const deck = ['BA', 'FR', 'IT', 'ES', 'DE', 'PL', 'PT', 'GR', 'SE', 'NO']
const help = (page: Page) => page.getByRole('region', { name: 'Indices' })
const option = (page: Page, name: string) => page.getByRole('option', { name, exact: true })
const active = (page: Page) => page.getByRole('option', { selected: true })
const phase = (page: Page, value: string) =>
  expect(page.locator('.game')).toHaveAttribute('data-phase', value)

test('une erreur explique, écarte et débloque les indices, puis la question revient', async ({
  page,
}) => {
  await load(page, {}, deck)
  const field = page.locator('input')
  const answer = async (name: string) => {
    await field.fill(name)
    await field.press('Enter')
  }

  // Première erreur : la ville est située et les capitales proches s’affichent.
  await answer('Belgrade')
  await phase(page, 'wrong')
  await expect(field).toHaveValue('')
  await expect(help(page).getByRole('list', { name: 'Réponses écartées' })).toContainText(
    'BelgradeSerbie',
  )
  await expect(help(page).locator('.hint-nearby li')).toHaveText([
    '1PodgoricaMonténégro',
    '2PristinaKosovo',
    '3ZagrebCroatie',
  ])
  await expect(help(page)).not.toContainText('Commence par')
  for (const [city, country] of [
    ['Belgrade', 'Serbie'],
    ['Zagreb', 'Croatie'],
  ]) {
    await expect(option(page, city)).toBeDisabled()
    await expect(option(page, city)).toHaveAccessibleDescription(country)
  }

  // Une réponse déjà écartée ne coûte rien.
  await answer('Zagreb')
  await expect(page.locator('.placed-label')).toHaveText('Déjà écartée')
  expect((await saved(page)).mistakes).toBe(1)

  // Deuxième erreur : la première lettre, et la liste s’y place.
  await answer('Vienne')
  await expect(help(page)).toContainText('Commence par S8 lettres')
  await expect(active(page)).toHaveText(/^S/)
  await expect(active(page)).toBeInViewport()
  await page.reload()
  await expect(help(page)).toContainText('VienneAutriche')
  await expect(active(page)).toHaveText(/^S/)

  // Troisième erreur : la réponse, et l’annonce du rappel.
  await answer('Athènes')
  await phase(page, 'revealed')
  await expect(field).toHaveValue('Sarajevo')
  await expect(page.getByText('Cette question reviendra dans la série.')).toBeVisible()
  await expect(page.locator('.waiting')).toHaveText('1 en attente')
  await page.locator('.continue').click()

  for (const id of ['FR', 'IT', 'ES']) {
    await expect(page.locator('h1')).toHaveText(placeById[id].country)
    await expect(page.locator('.recall-tag')).toHaveCount(0)
    await answer(placeById[id].capital)
    await page.locator('.continue').click()
  }
  await expect(page.locator('h1')).toHaveText('Bosnie-Herzégovine')
  await expect(page.locator('.recall-tag')).toHaveText('Rappel')
  await expect(page.getByRole('button', { name: 'Voir la réponse' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Passer la question' })).toBeDisabled()
  await expect(help(page)).toHaveCount(0)
  await expect(option(page, 'Sarajevo')).toBeEnabled()
  await page.reload()
  await expect(page.locator('.recall-tag')).toBeVisible()
  await answer('Sarajevo')
  await phase(page, 'correct')
  await page.locator('.continue').click()

  for (const id of deck.slice(4)) {
    await expect(page.locator('h1')).toHaveText(placeById[id].country)
    await answer(placeById[id].capital)
    await page.locator('.continue').click()
  }
  await expect(page).toHaveURL(/\/bilan$/)
  await expect(page.locator('.score strong')).toHaveText('9 / 10')
  await expect(page.locator('.result').first()).toContainText('Révélée, retrouvée ensuite')
})

test('le bouton donne deux indices puis la réponse, et chaque indice compte', async ({ page }) => {
  await load(page, { target: 'country' }, deck)
  const button = page.locator('.reveal')
  await expect(button).toHaveText('Un indice')
  await button.click()
  await expect(help(page)).toContainText('Pays aux capitales les plus proches')
  await expect(help(page)).toContainText('SerbieBelgrade')
  await expect(page.locator('input')).toBeFocused()
  await button.click()
  await expect(help(page)).toContainText('Commence par B17 lettres')
  await expect(button).toHaveText('Voir la réponse')
  await option(page, 'Bosnie-Herzégovine').click()
  await phase(page, 'correct')
  expect((await saved(page)).results).toEqual([{ id: 'BA', attempts: 3, revealed: false }])
  expect((await saved(page)).recalls).toEqual([])
})

test('ni indice ni limite en speedrun et aux autres niveaux', async ({ page }) => {
  await load(page, { speedrun: true }, deck)
  const field = page.locator('input')
  await expect(page.locator('.reveal')).toHaveText('Voir la réponse')
  for (const name of ['Belgrade', 'Vienne', 'Rome', 'Athènes']) {
    await field.fill(name)
    await field.press('Enter')
  }
  await expect.poll(async () => (await saved(page)).mistakes).toBe(4)
  await expect(help(page)).toHaveCount(0)
  await field.fill('Belgrade')
  await expect(option(page, 'Belgrade')).toBeEnabled()
})

test.describe('sur téléphone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 640 } })

  test('les indices laissent la liste utilisable, même clavier ouvert', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    // Des noms longs autour de Port-d’Espagne.
    await load(page, {}, ['TT', ...deck.slice(1)])
    await option(page, 'Accra').tap()
    await expect(help(page)).toContainText('AccraGhana')
    await page.locator('.reveal').tap()
    await expect(active(page)).toHaveText(/^P/)
    for (const [width, height] of [
      [360, 640],
      [320, 568],
      [412, 800],
      [390, 450],
    ]) {
      await page.setViewportSize({ width, height })
      await expect(active(page)).toBeInViewport({ ratio: 0.9 })
      await expect(page.getByRole('button', { name: 'Valider la réponse' })).toBeInViewport()
      await expect(page.getByRole('progressbar')).toBeInViewport()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
})
