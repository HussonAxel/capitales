import { expect, test, type Page } from '@playwright/test'
import { idsIn, placeById } from '../../src/data/places'
import { defaults } from '../../src/game/quiz'
import { choose, deck, load, saved } from '../helpers'

const speedrun = (page: Page) => page.getByRole('menuitemcheckbox', { name: /^Speedrun/ })
const chrono = (page: Page) => page.getByRole('timer', { name: 'Temps' })

async function answer(page: Page, value: string) {
  const field = page.locator('input')
  await field.fill(value)
  await field.press('Enter')
}

test('le chrono part à la première lettre, continue après rechargement et finit au bilan', async ({
  page,
}) => {
  await load(page, { level: 'expert' })
  await expect(chrono(page)).toHaveCount(0)
  await page.getByRole('button', { name: /^Difficulté,/ }).click()
  await speedrun(page).click()
  await expect(page.getByRole('button', { name: /^Difficulté,/ })).toHaveAccessibleName(
    'Difficulté, Extra difficile, Speedrun',
  )
  await expect(chrono(page)).toHaveText('0:00,0')
  await page.waitForTimeout(300)
  await expect(chrono(page)).toHaveText('0:00,0')

  await page.locator('input').fill('x')
  await expect(chrono(page)).not.toHaveText('0:00,0')
  const { clock } = await saved(page)
  await page.reload()
  expect((await saved(page)).clock).toEqual(clock)

  const ids = (await saved(page)).deck
  await page.getByRole('button', { name: 'Voir la réponse' }).click()
  await page.locator('.continue').click()
  for (const id of ids.slice(1)) {
    await expect(page.locator('h1')).toHaveText(placeById[id].country)
    await answer(page, placeById[id].capital)
  }
  await expect(page).toHaveURL(/\/bilan$/)
  const time = page.locator('.run-time')
  await expect(time).toContainText('Premier temps enregistré')
  await expect(time).toContainText('dont 10 s de pénalité')
  const shown = await time.locator('strong').innerText()
  await page.reload()
  await expect(time.locator('strong')).toHaveText(shown.trim())
})

test('un temps moins bon laisse le record, changer de niveau relance la série', async ({
  page,
}) => {
  // Un record d’avant les territoires, gardé pour les États de l’ONU.
  const settings = { level: 'expert', speedrun: true, unOnly: true } as const
  const done = deck.slice(0, 9).map((id) => ({ id, attempts: 1, revealed: false }))
  await page.addInitScript(() => {
    localStorage.setItem('meridien:records:v1', '{"capital:world:expert:10":1000}')
  })
  await load(page, settings, deck, {
    results: done,
    index: 9,
    clock: { startedAt: Date.now() - 65_000 },
  })
  await expect(chrono(page)).toHaveText(/^1:0\d,\d$/)

  await choose(page, 'Difficulté', 'Facile')
  const dialog = page.getByRole('dialog', { name: 'Nouvelle série ?' })
  await dialog.getByRole('button', { name: 'Annuler' }).click()
  expect((await saved(page)).settings.level).toBe('expert')

  await answer(page, placeById[deck[9]].capital)
  await expect(page).toHaveURL(/\/bilan$/)
  await expect(page.locator('.run-time')).toContainText('Ton record : 0:01,0')
  await page.getByRole('button', { name: /^Nouvelle série/ }).click()
  await expect(chrono(page)).toHaveText('0:00,0')
})

test.describe('sur téléphone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } })

  test('le chrono tient avec la plus longue série et des questions en attente', async ({
    page,
  }) => {
    const ids = idsIn(defaults)
    const count = 150
    await load(page, { level: 'expert', speedrun: true, size: 'all' }, ids, {
      results: ids.slice(0, count).map((id) => ({ id, attempts: 1, revealed: false })),
      index: count + 1,
      pending: { [ids[count]]: 0 },
      clock: { startedAt: Date.now() - 4_000_000 },
    })
    await expect(chrono(page)).toHaveText(/^1:06:4\d,\d$/)
    for (const width of [320, 375, 390]) {
      await page.setViewportSize({ width, height: 700 })
      await expect(chrono(page)).toBeInViewport({ ratio: 1 })
      await expect(page.getByRole('button', { name: 'Nouvelle série' })).toBeInViewport({
        ratio: 1,
      })
      const bar = await page.getByRole('progressbar').boundingBox()
      expect(bar!.width).toBeGreaterThan(20)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
  })
})
