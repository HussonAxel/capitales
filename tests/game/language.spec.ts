import { test, expect, type Page } from '@playwright/test'
import { defaults, startGame, type Game, type Settings } from '../../src/game/quiz'

const deck = ['GB', 'IT', 'ZA', 'BE', 'DE', 'PT', 'GN', 'LK', 'BR', 'CI']

async function load(page: Page, settings: Partial<Settings> = {}, patch: Partial<Game> = {}) {
  const game = { ...startGame({ ...defaults, ...settings }), deck, ...patch }
  await page.addInitScript((game) => {
    if (!localStorage.getItem('meridien:game:v1'))
      localStorage.setItem('meridien:game:v1', JSON.stringify(game))
  }, game)
  await page.goto('/')
}

async function speak(page: Page, name: 'Français' | 'English') {
  await page.getByRole('button', { name: /^(Langue|Language),/ }).click()
  await page.getByRole('menuitemradio', { name }).click()
}

test('change la langue en cours de partie et la retient', async ({ page }) => {
  await load(page)
  const html = page.locator('html')
  const question = page.locator('h1')
  const field = page.locator('input')
  await expect(html).toHaveAttribute('lang', 'fr')
  await expect(question).toHaveText('Royaume-Uni')
  await field.fill('Londres')
  await field.press('Enter')
  await field.press('Enter')
  await expect(question).toHaveText('Italie')

  await speak(page, 'English')
  await expect(html).toHaveAttribute('lang', 'en')
  await expect(page).toHaveTitle('Capitule — Countries and capitals')
  await expect(question).toHaveText('Italy')
  await expect(page.getByText('Find the capital')).toBeVisible()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')

  await page.reload()
  await expect(question).toHaveText('Italy')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')

  await speak(page, 'Français')
  await expect(html).toHaveAttribute('lang', 'fr')
  await expect(page).toHaveTitle('Capitule — Pays et capitales')
  await expect(question).toHaveText('Italie')
})

test('propose les noms de la langue choisie et accepte ceux de l’autre', async ({ page }) => {
  await load(page)
  const field = page.locator('input')
  const game = page.locator('.game')
  const options = page.getByRole('option')
  await field.fill('Lond')
  await expect(options).toHaveText('Londres')
  await field.fill('London')
  await expect(options).toHaveCount(0)
  await field.press('Enter')
  await expect(game).toHaveAttribute('data-phase', 'correct')
  await field.press('Enter')

  await speak(page, 'English')
  await field.fill('Lond')
  await expect(options).toHaveText('London')
  await field.fill('Milan')
  await field.press('Enter')
  await expect(page.getByText('Attempt 1 incorrect. Try again.')).toBeAttached()
  await field.fill('Rom')
  await expect(options.first()).toHaveText('Rome')
  await field.press('Enter')
  await expect(game).toHaveAttribute('data-phase', 'correct')
  await field.press('Enter')
  await expect(page.locator('h1')).toHaveText('South Africa')
  await field.fill('Le Cap')
  await expect(options).toHaveCount(0)
  await field.press('Enter')
  await expect(game).toHaveAttribute('data-phase', 'correct')
})

test('la fiche du pays suit la langue sans donner la réponse', async ({ page }) => {
  await load(page, { level: 'hard' }, { deck: ['IT', ...deck.filter((id) => id !== 'IT')] })
  await speak(page, 'English')
  const expand = page.getByRole('button', { name: 'Enlarge the map' })
  const card = page.getByRole('dialog')
  await expand.click()
  await expect(card).toContainText('Capital to find')
  await expect(card).toContainText('Euro')
  await expect(card).toContainText('UNESCO World Heritage Sites')
  await expect(card).toContainText('41.89° N')
  await expect(card).not.toContainText('Rome')
  await page.keyboard.press('Escape')
  await page.locator('input').fill('Rome')
  await page.locator('input').press('Enter')
  await expand.click()
  await expect(card.locator('.atlas-city')).toHaveText('Rome')
  await expect(card).toContainText('Eternal City')
  await card.getByRole('button', { name: 'Austria' }).click()
  await expect(card.locator('.atlas-city')).toHaveText('Vienna')
})

test('le bilan traduit les pays, les notes et les villes admises', async ({ page }) => {
  const results = deck.map((id) => ({ id, attempts: 1, revealed: false }))
  await load(page, {}, {
    index: deck.length,
    results: results.map((result) =>
      result.id === 'ZA' ? { ...result, attempts: 2, alternative: 'Le Cap' } : result,
    ),
  } as Partial<Game>)
  await expect(page).toHaveURL(/\/bilan$/)
  const southAfrica = page.locator('.result').first()
  await expect(southAfrica).toContainText('Afrique du Sud')
  await expect(southAfrica).toContainText('(Le Cap)')
  await speak(page, 'English')
  await expect(southAfrica).toContainText('South Africa')
  await expect(southAfrica).toContainText('(Cape Town)')
  await expect(southAfrica).toContainText('Bloemfontein the judicial capital')
  await expect(page.getByRole('button', { name: 'Review my mistake (1)' })).toBeVisible()
})

test.describe('sur téléphone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('garde le choix de langue et l’aide à portée de doigt', async ({ page }) => {
    await load(page)
    for (const name of ['English', 'Français'] as const) {
      await page.getByRole('button', { name: /^(Langue|Language),/ }).tap()
      await page.getByRole('menuitemradio', { name }).tap()
      for (const width of [320, 360, 390]) {
        await page.setViewportSize({ width, height: 740 })
        await expect(page.getByRole('button', { name: /^(Langue|Language),/ })).toBeInViewport()
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        ).toBeTruthy()
      }
    }
    await page.getByRole('button', { name: 'Comment jouer ?' }).tap()
    await page.getByRole('dialog').getByRole('button', { name: 'Raccourcis clavier' }).tap()
    await expect(page.getByRole('dialog')).toContainText('Passer la question')
  })
})
