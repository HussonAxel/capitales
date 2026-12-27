import { expect, test, type Page } from '@playwright/test'
import { load, saved } from '../helpers'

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
