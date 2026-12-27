import { expect, test } from '@playwright/test'
import { choose, deck, load, saved } from '../helpers'

test('recherche, bande verticale, flèches, complétion, validation et reprise', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load(page)
  const field = page.getByRole('combobox')
  await expect(field).toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(231)
  await field.fill('Pa')
  const paris = page.getByRole('option', { name: 'Paris' })
  const kampala = page.getByRole('option', { name: 'Kampala' })
  await expect(paris).toBeVisible()
  await expect(kampala).toBeAttached()
  await expect
    .poll(async () => {
      const a = await paris.locator('.hit').boundingBox()
      const b = await kampala.locator('.hit').boundingBox()
      return Math.abs(a!.x - b!.x)
    })
    .toBeLessThan(1)
  await field.fill('par')
  await field.press('ArrowDown')
  await expect(paris).toHaveAttribute('aria-selected', 'true')
  await field.press('Tab')
  await expect(field).toHaveValue('Paris')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  await expect(page.locator('h1')).toHaveText('Italie')
  await expect(field).toHaveValue('')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Italie')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1')
  await field.fill('Rome')
  await page.getByRole('option', { name: 'Rome', exact: true }).click()
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
})

test('propose seulement les noms français et accepte les variantes sans suggestion', async ({
  page,
}) => {
  await load(page, {}, ['PT', ...deck.filter((id) => id !== 'PT')])
  const field = page.locator('input')
  await field.fill('Lisbo')
  await field.press('n')
  await expect(page.getByRole('option')).toHaveText('Lisbonne')
  await field.press('Tab')
  await expect(field).toHaveValue('Lisbonne')
  await field.fill('Lisboa')
  await expect(page.getByRole('option')).toHaveCount(0)
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
})

test('valide UK sans imposer Ukraine et respecte un choix explicite', async ({ page }) => {
  await load(page, { target: 'country' }, [
    'GB',
    'UA',
    ...deck.filter((id) => id !== 'GB').slice(0, 8),
  ])
  const field = page.locator('input')
  await field.fill('UK')
  const ukraine = page.getByRole('option', { name: 'Ukraine' })
  await expect(ukraine).toHaveAttribute('aria-selected', 'false')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  await field.press('Enter')
  await field.fill('UK')
  await field.press('ArrowDown')
  await expect(ukraine).toHaveAttribute('aria-selected', 'true')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
})

test('mode difficile, masquage des deux côtés et nouvel essai sans aide', async ({ page }) => {
  await load(page)
  await choose(page, 'Difficulté', 'Difficile')
  const field = page.getByRole('textbox')
  await field.fill('PA')
  const rows = page.getByRole('listitem')
  await expect(rows.filter({ hasText: /^Pa.{3}$/ })).toHaveCount(1)
  await expect(rows.filter({ hasText: /^.{3}pa.{2}$/ })).toHaveCount(1)
  await expect(page.locator('.choices')).not.toContainText('Paris')
  await expect(page.getByRole('option')).toHaveCount(0)
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'wrong')
  await expect(page.locator('h1')).toHaveText('France')
  expect((await saved(page)).mistakes).toBe(1)
  await page.keyboard.type('paris')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  expect((await saved(page)).results[0]).toEqual({ id: 'FR', attempts: 2, revealed: false })
})

test('sens inverse, aucune suggestion et changement de niveau sur la même question', async ({
  page,
}) => {
  await load(page, { target: 'country', level: 'expert' }, ['CI', ...deck.slice(0, 9)])
  const field = page.getByRole('textbox')
  await expect(page.locator('h1')).toHaveText('Yamoussoukro')
  await field.fill('co')
  await expect(page.locator('.choices,.answer-meta,.masked-help')).toHaveCount(0)
  await field.fill('COTE D IVOIRE')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  await field.press('Enter')
  await expect(page.locator('h1')).toHaveText('Paris')
  await choose(page, 'Difficulté', 'Facile')
  await expect(page.locator('h1')).toHaveText('Paris')
  await expect(page.getByRole('option', { name: 'France' })).toBeAttached()
  await choose(page, 'Zone', 'Europe')
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(page.locator('h1')).toHaveText('Paris')
  await choose(page, 'Zone', 'Europe')
  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByRole('option')).toHaveCount(54)
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
})

test('conserve le nom de la capitale admise après validation', async ({ page }) => {
  await load(page, { level: 'hard' }, ['ZA', ...deck.slice(0, 9)])
  const field = page.locator('input')
  await field.fill('le cap')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  await expect(field).toHaveValue('Le Cap')
  expect((await saved(page)).results[0].alternative).toBe('Le Cap')
})

test('le défilement change les caractères cachés, ne livre rien au survol et révèle sur demande', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load(page, { level: 'hard' })
  await page.locator('input').fill('Pa')
  const row = page.getByRole('listitem', { name: '0 caractères masqués, Pa, 3 caractères masqués' })
  await expect(row).toBeVisible()
  const snapshots = await row.evaluate(
    (node) =>
      new Promise<string[]>((resolve) => {
        const values: string[] = []
        const observer = new MutationObserver(() => {
          values.push(node.textContent!)
          if (values.length >= 5) {
            observer.disconnect()
            resolve(values)
          }
        })
        observer.observe(node, { characterData: true, subtree: true })
      }),
  )
  expect(new Set(snapshots).size).toBeGreaterThan(2)
  expect(snapshots.every((word) => /^Pa.{3}$/.test(word) && /[^A-Za-z]/.test(word))).toBe(true)
  await row.hover()
  await expect(row).not.toContainText('Paris')
  await page.getByRole('button', { name: 'Voir la réponse' }).click()
  const solution = page.locator('.solution')
  await expect(solution).not.toHaveText('Paris')
  await expect(solution).toHaveText('Paris')
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

// Observe la synthèse réelle, sans se substituer au moteur Web Audio.
