import { test, expect, type Page } from '@playwright/test'
import { placeById } from '../src/data/places'
import { defaults, startGame, type Game, type Settings } from '../src/game/quiz'

const deck = ['FR', 'IT', 'BE', 'DE', 'PT', 'GB', 'GN', 'LK', 'BR', 'CI']

async function load(page: Page, settings: Partial<Settings> = {}, ids = deck) {
  const game = { ...startGame({ ...defaults, ...settings }), deck: ids }
  await page.addInitScript((game) => {
    if (!localStorage.getItem('meridien:game:v1'))
      localStorage.setItem('meridien:game:v1', JSON.stringify(game))
  }, game)
  await page.goto('/')
  await expect(page.locator('input')).toBeVisible()
}

async function saved(page: Page): Promise<Game> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('meridien:game:v1')!))
}

async function choose(page: Page, title: string, value: string) {
  await page.getByRole('button', { name: new RegExp(`^${title},`) }).click()
  await page.getByRole('menuitemradio', { name: new RegExp(`^${value}`) }).click()
}

test('recherche, bande verticale, flèches, complétion, validation et reprise', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load(page)
  const field = page.getByRole('combobox')
  await expect(field).toBeFocused()
  await expect(page.getByRole('option')).toHaveCount(195)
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
  await expect(page.getByRole('option')).toHaveCount(44)
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
})

test('correction, bilan, rechargement et seconde série ciblée', async ({ page }) => {
  await load(page, { level: 'expert' })
  const field = page.locator('input')
  await field.fill('Lyon')
  await field.press('Enter')
  for (const id of deck) {
    if (id === 'IT') {
      await page.getByRole('button', { name: 'Voir la réponse' }).click()
      await expect(field).toHaveValue('Rome')
      await page.reload()
      await expect(field).toHaveValue('Rome')
    } else {
      await field.fill(placeById[id].capital)
      await field.press('Enter')
      await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
    }
    await page.locator('.continue').click()
  }
  await expect(page).toHaveURL(/\/bilan$/)
  await expect(page.locator('.score strong')).toHaveText('8 / 10')
  await expect(page.locator('.result')).toHaveCount(10)
  await page.getByRole('button', { name: 'Localiser Italie' }).click()
  await expect(page.getByRole('dialog').locator('.atlas-city')).toHaveText('Rome')
  await page.keyboard.press('Escape')
  await page.reload()
  await page.getByRole('button', { name: 'Revoir mes erreurs (2)' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '2')
  expect((await saved(page)).deck.sort()).toEqual(['FR', 'IT'])
  for (const id of (await saved(page)).deck) {
    await field.fill(placeById[id].capital)
    await field.press('Enter')
    await page.locator('.continue').click()
  }
  await expect(page.locator('.score strong')).toHaveText('2 / 2')
  await expect(page.getByText('Tout juste !')).toBeVisible()
  await page.getByRole('button', { name: 'Nouvelle série' }).click()
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '10')
})

test('sélecteurs du jeu et raccourcis', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Comment jouer ?' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await choose(page, 'Sens', 'Capitale → Pays')
  await choose(page, 'Longueur de la série', '20 questions')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '20')
  await choose(page, 'Zone', 'Océanie')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '14')
  await expect(page.getByRole('option')).toHaveCount(14)
  await choose(page, 'Zone', 'Monde')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '195')
  await page.getByRole('combobox').press('ArrowUp')
  await expect(page.getByRole('option', { name: 'Zimbabwe' })).toBeInViewport()
  await page.getByRole('button', { name: 'Nouvelle série' }).click()
  await expect(page.getByRole('option').first()).toBeInViewport()
})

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
async function countSounds(page: Page) {
  const meter = await page.evaluateHandle(() => {
    const state = { starts: 0 }
    OscillatorNode.prototype.start = new Proxy(OscillatorNode.prototype.start, {
      apply(start, node, args) {
        state.starts++
        return Reflect.apply(start, node, args)
      },
    })
    return state
  })
  return () => meter.evaluate((state) => state.starts)
}

test('deux essais identiques pendant le fond rouge relancent le son et le signal visuel', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load(page, { level: 'expert' })
  const starts = await countSounds(page)
  const field = page.getByRole('textbox')
  await field.fill('Lyon')
  expect(await starts()).toBe(0)
  await field.press('Enter')
  await expect(page.locator('.incorrect')).toContainText('Essai 1')
  await expect.poll(starts).toBeGreaterThan(0)
  const firstSound = await starts()
  const pulse = await page.locator('.miss-pulse').elementHandle()
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'wrong')
  await field.press('Enter')
  await expect(page.locator('.incorrect')).toContainText('Essai 2')
  await expect(page.locator('.sr-only')).toContainText('Essai 2 incorrect')
  await expect.poll(starts).toBeGreaterThan(firstSound)
  expect(await pulse!.evaluate((element) => element.isConnected)).toBe(false)
  await expect(page.locator('.miss-pulse')).toHaveCount(1)
  await expect(field).toBeFocused()
  await page.keyboard.type('Paris')
  await expect(page.locator('.miss-pulse')).toHaveCount(0)
  await field.press('Enter')
  await expect(page.locator('.sparkles')).toHaveCount(1)
  await expect(page.locator('.streak')).toHaveCount(0)
  expect((await saved(page)).results[0].attempts).toBe(3)
})

test('le silence persiste après rechargement et laisse les retours visuels actifs', async ({
  page,
}) => {
  await load(page, { level: 'hard' })
  const sound = page.getByRole('button', { name: 'Sons du jeu' })
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await sound.click()
  await page.reload()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  const starts = await countSounds(page)
  const field = page.getByRole('textbox')
  await field.fill('Madrid')
  await field.press('Enter')
  await field.press('Enter')
  await expect(page.locator('.incorrect')).toContainText('Essai 2')
  await expect(page.locator('.miss-pulse')).toBeHidden()
  expect(await starts()).toBe(0)
  await sound.click()
  await expect.poll(starts).toBeGreaterThan(0)
  await expect(field).toBeFocused()
})

test('deux réussites sans erreur affichent une série même avec animations réduites', async ({
  page,
}) => {
  await load(page, { level: 'expert' })
  const field = page.getByRole('textbox')
  await field.fill('Paris')
  await field.press('Enter')
  await field.press('Enter')
  await field.fill('Rome')
  await field.press('Enter')
  await expect(page.locator('.streak')).toHaveText('2 de suite')
  await expect(page.locator('.sparkles')).toHaveCount(0)
})

test('passe, revient au brouillon et reprend les essais en attente après rechargement', async ({
  page,
}) => {
  await load(page, { level: 'expert' })
  const skip = page.getByRole('button', { name: 'Passer la question' })
  const back = page.getByRole('button', { name: 'Question précédente' })
  const field = page.locator('input')
  await expect(back).toBeDisabled()
  await field.fill('Pa')
  await skip.click()
  await expect(page.locator('h1')).toHaveText('Italie')
  await expect(field).toBeFocused()
  await expect(field).toHaveValue('')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  await expect(page.locator('.waiting')).toHaveText('1 en attente')
  await field.fill('Lisbonne')
  await field.press('Enter')
  await back.click()
  await expect(page.locator('h1')).toHaveText('France')
  await expect(field).toHaveValue('Pa')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'typing')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('France')
  await expect(field).toHaveValue('')
  await field.fill('Paris')
  await field.press('Enter')
  await field.press('Enter')
  await expect(page.locator('h1')).toHaveText('Italie')
  await expect(page.locator('.waiting')).toHaveCount(0)
  await expect(back).toBeDisabled()
  await field.fill('Rome')
  await field.press('Enter')
  expect((await saved(page)).results.map((r) => r.attempts)).toEqual([1, 2])
})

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

test('raccourcis précédent, suivant, révéler, personnalisation et persistance locale', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load(page, { level: 'easy' })
  const field = page.getByRole('combobox')
  await expect(field).toBeFocused()
  await expect(page.locator('h1')).toHaveText('France')

  // Passer puis revenir via les raccourcis clavier tout en gardant le focus dans le champ.
  await field.fill('Pa')
  await page.keyboard.press('Control+ArrowRight')
  await expect(page.locator('h1')).toHaveText('Italie')
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()

  await page.keyboard.press('Control+ArrowLeft')
  await expect(page.locator('h1')).toHaveText('France')
  await expect(field).toHaveValue('Pa')

  // Révéler puis continuer au clavier.
  await page.keyboard.press('Control+i')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'revealed')
  await page.keyboard.press('Control+ArrowRight')
  await expect(page.locator('h1')).toHaveText('Italie')

  // Ouvrir le panneau des raccourcis via Mod+K et vérifier le catalogue complet.
  await page.keyboard.press('Control+k')
  const modal = page.getByRole('dialog', { name: 'Raccourcis clavier' })
  await expect(modal).toBeVisible()
  await expect(modal).toContainText('Question précédente')
  await expect(modal).toContainText('Question suivante')
  await expect(modal).toContainText('Compléter la saisie')
  await expect(modal).toContainText('Globe interactif')

  // Enregistrer un raccourci personnalisé, rejeter une lettre nue et un conflit.
  const editNext = modal.getByRole('button', {
    name: /Modifier le raccourci « Question suivante »/,
  })
  await editNext.click()
  await expect(editNext).toContainText('Appuie…')

  await page.keyboard.press('p')
  await expect(modal.getByRole('alert')).toContainText('Ctrl, Alt ou ⌘')

  await page.keyboard.press('Control+ArrowLeft')
  await expect(modal.getByRole('alert')).toContainText('Question précédente')

  // Échap annule l’enregistrement sans fermer la fenêtre.
  await page.keyboard.press('Escape')
  await expect(modal).toBeVisible()
  await expect(editNext).not.toContainText('Appuie…')

  // Enregistrer Alt+ArrowRight et vérifier la persistance dans localStorage.
  await editNext.click()
  await page.keyboard.press('Alt+ArrowRight')
  await expect(modal.locator('.shortcut-badge')).toHaveText('Modifié')

  const savedHotkeys = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('meridien:hotkeys:v1')!),
  )
  expect(savedHotkeys['question.next']).toBe('Alt+ArrowRight')

  // Fermer et tester le nouveau raccourci après rechargement.
  await modal.getByRole('button', { name: 'Retour au jeu' }).click()
  await expect(modal).toHaveCount(0)

  await page.reload()
  await expect(page.locator('h1')).toHaveText('Italie')
  await page.keyboard.press('Alt+ArrowRight')
  await expect(page.locator('h1')).toHaveText('Belgique')

  // Réinitialiser tous les raccourcis.
  await page.getByRole('button', { name: 'Raccourcis clavier' }).click()
  await expect(modal).toBeVisible()
  await modal.getByRole('button', { name: 'Tout réinitialiser' }).click()
  await expect(modal.locator('.shortcut-badge')).toHaveCount(0)
  const resetHotkeys = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('meridien:hotkeys:v1')!),
  )
  expect(resetHotkeys).toEqual({})
})

test('animations de saisie, curseur fluide, défilement liquide et keycaps réactifs', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await load(page, { level: 'easy' })
  const field = page.getByRole('combobox')
  await expect(page.locator('.liquid-caret')).toBeVisible()
  await expect(page.locator('.choice-indicator')).toBeVisible()

  await field.pressSequentially('pa', { delay: 25 })
  await expect(page.locator('.entry-ripple')).toBeAttached()

  // Presser la flèche bas allume le keycap correspondant et fait glisser l’indicateur.
  await field.press('ArrowDown')
  await expect(page.locator('.commands .keycap.pressed')).toHaveCount(1)
  await expect(page.locator('.choice.active')).toContainText('Panama')

  // Compléter avec Tab illumine le keycap Tab.
  await field.press('Tab')
  await expect(field).toHaveValue('Panama')
  await expect(page.locator('.commands .keycap.pressed', { hasText: 'Tab' })).toBeVisible()

  // Effacer avec Échap puis boucler vers le bas de la liste avec défilement fluide.
  await field.press('Escape')
  await expect(field).toHaveValue('')
  await field.press('ArrowUp')
  await expect(
    page.getByRole('option', { name: 'Yerevan' }).or(page.getByRole('option').last()),
  ).toBeInViewport()
})

test('compte facultatif, streaks quotidiens, stats, séance d’erreurs récurrentes et suppression', async ({
  page,
}) => {
  await load(page, { level: 'expert' })
  const email = `joueur-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@meridien.test`
  const password = 'MotDePasse-Securise-2026!'

  // 1. Le jeu fonctionne sans compte. Ouvrir la fenêtre compte facultatif et s’inscrire.
  await page.getByRole('button', { name: 'Compte et sauvegarde' }).click()
  const modal = page.getByRole('dialog', { name: 'Compte (facultatif)' })
  await expect(modal).toBeVisible()
  await modal.getByRole('tab', { name: 'Créer un compte' }).click()
  await modal.getByLabel('Nom ou pseudo').fill('Camille')
  await modal.getByLabel('Adresse e-mail').fill(email)
  await modal.getByLabel('Mot de passe').fill(password)
  await modal.getByRole('button', { name: 'Créer mon compte' }).click()
  await expect(modal).toHaveCount(0)

  // 2. Jouer 2 questions : une erreur sur France (révélée), une réussite nette sur Italie.
  await page.getByRole('button', { name: 'Voir la réponse' }).click()
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'revealed')
  await page.locator('.continue').click()

  const field = page.locator('input')
  await field.fill('Rome')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')

  // 3. Ouvrir le tableau de bord Statistiques via la pilule streak de l’en-tête.
  const statsLink = page.getByRole('link', { name: 'Statistiques et erreurs récurrentes' })
  await expect(statsLink).toContainText('1j')
  await statsLink.click()
  await expect(page).toHaveURL(/\/stats$/)
  await expect(page.locator('#stats-title')).toHaveText('Statistiques')
  await expect(page.locator('.kpi-streak')).toContainText('1jour')
  await expect(page.locator('.mistakes-list')).toContainText('France')
  await expect(page.locator('.mistakes-list')).not.toContainText('Italie')

  // 4. Lancer une séance dédiée sur les erreurs récurrentes (doit contenir uniquement France).
  await page.getByRole('button', { name: /Lancer la séance \(1\)/ }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('h1')).toHaveText('France')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '1')

  // 5. Ouvrir le compte et supprimer définitivement le compte avec confirmation du mot de passe.
  await page.getByRole('button', { name: 'Compte (Camille)' }).click()
  const accountModal = page.getByRole('dialog', { name: 'Mon compte' })
  await expect(accountModal).toBeVisible()
  await accountModal.getByRole('button', { name: 'Supprimer définitivement mon compte' }).click()
  await accountModal.getByPlaceholder('Mot de passe actuel').fill(password)
  await accountModal.getByRole('button', { name: 'Confirmer la suppression' }).click()
  await expect(accountModal).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Compte et sauvegarde' })).toBeVisible()
})
