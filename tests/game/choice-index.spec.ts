import { defaults } from '../../src/game/quiz'
import { expect, test, type Page } from '@playwright/test'
import { idsIn } from '../../src/data/places'
import { choose, deck, load, saved } from '../helpers'

const letter = (page: Page, name: string) =>
  page.getByRole('button', { name: `Aller à la lettre ${name}`, exact: true })
const active = (page: Page) => page.getByRole('option', { selected: true })
const position = (page: Page) => page.locator('.match-position [aria-hidden="true"]')

test('clic, glissement et parcours de l’index au clavier sans valider', async ({ page }) => {
  await load(page, { speedrun: true })
  const field = page.getByRole('combobox')
  const index = page.getByRole('group', { name: 'Index alphabétique' })
  await expect(index.getByRole('button')).toHaveCount(24)
  await expect(position(page)).toHaveText('1 / 231')
  await page.getByRole('listbox').evaluate((list) => {
    list.scrollTop = list.scrollHeight / 2
  })
  await expect(active(page)).toBeInViewport()
  await expect(position(page)).not.toHaveText('1 / 231')
  await expect(index.locator('[aria-current]')).toHaveText('M')
  await letter(page, 'M').click()
  await expect(active(page)).toHaveText('Madrid')
  await expect(active(page)).toBeInViewport()
  await expect(letter(page, 'M')).toHaveAttribute('aria-current', 'true')
  await expect(position(page)).toHaveText('111 / 231')
  await expect(field).toBeFocused()
  expect((await saved(page)).clock?.startedAt).toBeTruthy()

  const z = await letter(page, 'Z').boundingBox()
  await page.mouse.down()
  await page.mouse.move(z!.x + z!.width / 2, z!.y + z!.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(active(page)).toHaveText('Zagreb')
  await expect(position(page)).toHaveText('231 / 231')
  await expect(active(page)).toBeInViewport()
  await letter(page, 'Z').press('Home')
  await expect(letter(page, 'A')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(letter(page, 'B')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(field).toBeFocused()
  await expect(active(page)).toHaveText(/^B/)
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'typing')
  expect((await saved(page)).mistakes).toBe(0)

  await field.fill('par')
  await expect(index).toHaveCount(0)
  await expect(position(page)).toHaveText('1 / 2')
  await field.press('ArrowDown')
  await expect(position(page)).toHaveText('2 / 2')
  await field.fill('zzzz')
  await expect(position(page)).toHaveText('0 / 0')
  await field.press('Escape')
  await expect(index).toBeVisible()
  await expect(position(page)).toHaveText('1 / 231')
})

for (const reducedMotion of ['no-preference', 'reduce'] as const) {
  const animated = reducedMotion === 'no-preference'
  test(`la pastille et la liste ${animated ? 'glissent' : 'passent sans animation'} vers la lettre choisie`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await load(page)
    const pill = page.locator('.letter-indicator')
    const start = (await pill.boundingBox())!.y
    // Relève les positions à chaque image, dès avant le clic.
    const frames = await page.evaluateHandle(() => {
      const frames: { scroll: number; pill: number }[] = []
      const list = document.querySelector('.choices')!
      const pill = document.querySelector('.letter-indicator')!
      requestAnimationFrame(function record() {
        frames.push({ scroll: list.scrollTop, pill: pill.getBoundingClientRect().y })
        requestAnimationFrame(record)
      })
      return frames
    })
    await letter(page, 'M').click()
    await expect(active(page)).toHaveText('Madrid')
    await expect(pill).toHaveText('M')
    const target = (await letter(page, 'M').boundingBox())!.y
    await expect.poll(async () => Math.abs((await pill.boundingBox())!.y - target)).toBeLessThan(1)
    await expect(page.locator('.letter-preview')).toHaveCount(0)

    const seen = await frames.jsonValue()
    const end = seen.at(-1)!.scroll
    const between = (value: number, from: number, to: number) => value > from + 1 && value < to - 1
    const scrolling = seen.filter(({ scroll }) => between(scroll, 0, end))
    const gliding = seen.filter((frame) => between(frame.pill, start, target))
    expect(scrolling.length > 2).toBe(animated)
    expect(gliding.length > 2).toBe(animated)
    await expect(active(page)).toBeInViewport()
  })
}

test('la dernière réponse disponible reste accessible puis la nouvelle série libère tout', async ({
  page,
}) => {
  const ids = idsIn(defaults)
  const index = ids.indexOf('HR')
  await load(page, { size: 'all' }, ids, {
    index,
    results: ids.filter((id) => id !== 'HR').map((id) => ({ id, attempts: 1, revealed: false })),
  })
  const field = page.getByRole('combobox')
  await expect(active(page)).toHaveText('Zagreb')
  await expect(active(page)).toBeInViewport()
  await field.press('ArrowDown')
  await field.press('ArrowUp')
  await expect(active(page)).toHaveText('Zagreb')
  await field.fill('London')
  await expect(page.locator('.empty')).toHaveText('Déjà placée')
  await field.press('Enter')
  expect((await saved(page)).mistakes).toBe(0)
  await page.getByRole('button', { name: 'Nouvelle série' }).click()
  await page.getByRole('button', { name: 'Commencer' }).click()
  await expect(page.getByRole('option', { disabled: true })).toHaveCount(0)
  await expect(position(page)).toHaveText('1 / 231')
})

test('les capitales placées sont barrées et ignorées au clic, aux flèches et avec Tab', async ({
  page,
}) => {
  await load(page, {}, ['AS', 'HR', ...deck.slice(0, 8)], {
    index: 2,
    results: [
      { id: 'AS', attempts: 1, revealed: false },
      { id: 'HR', attempts: 0, revealed: true },
    ],
  })
  const field = page.getByRole('combobox')
  await expect(letter(page, 'Z')).toHaveAttribute('aria-disabled', 'true')
  await letter(page, 'P').click()
  await expect(active(page)).toHaveText('Palikir')
  const used = page.getByRole('option', { name: 'Pago Pago' })
  await expect(used).toBeDisabled()
  await expect(used).toHaveAccessibleDescription('Déjà placée')
  await expect(used.locator('.after')).toHaveCSS('text-decoration-line', 'line-through')
  await expect(used.locator('svg')).toBeVisible()
  await used.hover()
  await used.click({ force: true })
  await expect(active(page)).toHaveText('Palikir')
  await field.press('ArrowUp')
  await expect(active(page)).toHaveText(/^O/)
  await field.press('ArrowDown')
  await expect(active(page)).toHaveText('Palikir')
  await field.fill('pa')
  await field.press('Tab')
  await expect(field).toHaveValue('Palikir')
  await field.fill('Pago')
  await expect(position(page)).toHaveText('0 / 1')
  await expect(field).not.toHaveAttribute('aria-activedescendant')
  await field.press('Enter')
  await field.fill('Zagreb')
  await field.press('Enter')
  await expect(active(page)).toHaveCount(0)
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'typing')
  expect((await saved(page)).mistakes).toBe(0)
  await field.fill('Paris')
  await field.press('Enter')
  await expect(page.locator('.game')).toHaveAttribute('data-phase', 'correct')
  await page.reload()
  await expect(page.getByRole('option', { name: 'Paris' })).toBeDisabled()
  await expect(page.getByRole('option', { disabled: true })).toHaveCount(3)
})

test('un pays placé ne valide pas son voisin et reste marqué après un changement de langue', async ({
  page,
}) => {
  await load(page, { target: 'country' }, ['NE', 'NG', ...deck.slice(0, 8)])
  const field = page.getByRole('combobox')
  await field.fill('Niger')
  await field.press('Enter')
  await page.locator('.continue').click()
  await field.fill('Niger')
  await expect(page.getByRole('option', { name: 'Niger', exact: true })).toBeDisabled()
  await expect(page.getByText('Déjà placé', { exact: true })).toBeVisible()
  await field.press('Enter')
  await expect(page.locator('h1')).toHaveText('Abuja')
  expect((await saved(page)).mistakes).toBe(0)
  await field.press('ArrowDown')
  await expect(active(page)).toHaveText('Nigeria')
  await field.press('Enter')
  await page.locator('.continue').click()
  await choose(page, 'Langue', 'English')
  await expect(page.getByRole('group', { name: 'Alphabetical index' })).toBeVisible()
  await expect(page.getByRole('option', { name: 'Nigeria' })).toHaveAccessibleDescription(
    'Already placed',
  )
  await choose(page, 'Difficulty', 'Hard')
  await page.getByRole('textbox').fill('Nig')
  await expect(page.locator('.alphabet-index, .match-position, .placed-mark')).toHaveCount(0)
  await expect(page.getByRole('listitem').first()).toBeVisible()
})

test.describe('sur téléphone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } })

  test('le glissement continu sélectionne la première capitale de chaque lettre', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await load(page)
    const client = await page.context().newCDPSession(page)
    for (const name of ['A', 'D', 'E', 'I', 'M', 'Q', 'Z']) {
      const box = (await letter(page, name).boundingBox())!
      await client.send('Input.dispatchTouchEvent', {
        type: name === 'A' ? 'touchStart' : 'touchMove',
        touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
      })
      const first = page
        .getByRole('option', { name: new RegExp(`^${name === 'E' ? '[EÉ]' : name}`) })
        .first()
      await expect(first).toHaveAttribute('aria-selected', 'true')
      await expect(first).toBeInViewport()
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(active(page)).toHaveText('Zagreb')
    expect((await saved(page)).mistakes).toBe(0)
  })

  test('atteint les deux extrémités de l’index au toucher même sur un petit écran', async ({
    page,
  }) => {
    await load(page)
    for (const [width, height] of [
      [320, 568],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await letter(page, 'Z').tap()
      await expect(active(page)).toHaveText('Zagreb')
      await expect(active(page)).toBeInViewport()
      await letter(page, 'A').tap()
      await expect(active(page)).toHaveText('Abou Dabi')
      await expect(position(page)).toBeInViewport()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
})
