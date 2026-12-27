import { expect, test } from '@playwright/test'
import { load } from '../helpers'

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
