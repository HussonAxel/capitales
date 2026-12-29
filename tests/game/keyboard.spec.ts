import { expect, test } from '@playwright/test'
import { load } from '../helpers'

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

  // Deux indices, révéler puis continuer au clavier.
  await page.keyboard.press('Control+i')
  await expect(page.locator('.hint-nearby')).toBeVisible()
  await page.keyboard.press('Control+i')
  await expect(page.locator('.hint-letter')).toBeVisible()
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
  await expect(page.locator('.choice.active')).toContainText('Palikir')

  // Compléter avec Tab illumine le keycap Tab.
  await field.press('Tab')
  await expect(field).toHaveValue('Palikir')
  await expect(page.locator('.commands .keycap.pressed', { hasText: 'Tab' })).toBeVisible()

  // Effacer avec Échap puis boucler vers le bas de la liste avec défilement fluide.
  await field.press('Escape')
  await expect(field).toHaveValue('')
  await field.press('ArrowUp')
  await expect(
    page.getByRole('option', { name: 'Yerevan' }).or(page.getByRole('option').last()),
  ).toBeInViewport()
})
