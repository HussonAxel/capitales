import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Effect } from 'effect'
import {
  BarChart3,
  Download,
  Flame,
  LogIn,
  LogOut,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { api } from '../game/api'
import { authClient } from '../game/auth'
import { sounds } from '../game/sounds'
import type { Messages } from '../i18n/fr'
import { useLanguage } from '../language'
import { useSession } from '../session'
import type { RecordAnswerInput } from '../shared/schemas'
import { formatLocalDate } from '../shared/stats'
import { Modal } from './Controls'

type AccountError = keyof Messages['account']['errors']

function mapAuthError(code: string | undefined, message: string | undefined): AccountError {
  switch (code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
    case 'INVALID_PASSWORD':
      return 'credentials'
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'exists'
    case 'PASSWORD_TOO_SHORT':
      return 'passwordShort'
    case 'PASSWORD_TOO_LONG':
      return 'passwordLong'
    case 'INVALID_EMAIL':
      return 'emailInvalid'
    case 'TOO_MANY_REQUESTS':
      return 'tooMany'
    default:
      return message?.toLowerCase().includes('fetch') ? 'unreachable' : 'unknown'
  }
}

export function AccountDialog({ close }: { close: () => void }) {
  const { t } = useLanguage()
  const { game, user, backendAvailable, streak, stats, refreshAccount, syncBatch } = useSession()
  const navigate = useNavigate()

  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [importCurrent, setImportCurrent] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AccountError | null>(null)
  const [exported, setExported] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')

  const importableCount = game.results.length

  async function importSessionResultsIfRequested() {
    if (!importCurrent || game.results.length === 0) return
    const today = formatLocalDate()
    const entries: RecordAnswerInput[] = game.results.map((result) => ({
      placeId: result.id,
      target: game.settings.target,
      level: game.settings.level,
      attempts: result.attempts,
      revealed: result.revealed,
      localDate: today,
    }))
    await syncBatch(entries)
  }

  async function handleAuthSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const trimmedEmail = email.trim()
    const trimmedName = name.trim()

    if (!trimmedEmail) {
      setError('emailMissing')
      return
    }
    if (mode === 'signup' && trimmedName.length < 2) {
      setError('nameShort')
      return
    }
    if (password.length < 10) {
      setError('passwordShort')
      return
    }

    setBusy(true)
    try {
      const response =
        mode === 'signup'
          ? await authClient.signUp.email({
              name: trimmedName,
              email: trimmedEmail,
              password,
            })
          : await authClient.signIn.email({
              email: trimmedEmail,
              password,
            })

      if (response.error) {
        sounds.wrong()
        setError(mapAuthError(response.error.code, response.error.message))
        return
      }

      await refreshAccount()
      await importSessionResultsIfRequested()
      sounds.select()
      close()
    } catch {
      sounds.wrong()
      setError('unreachable')
    } finally {
      setBusy(false)
    }
  }

  async function handleSignOut() {
    setBusy(true)
    setError(null)
    try {
      await authClient.signOut()
      await refreshAccount()
      sounds.tap()
      close()
    } catch {
      setError('signOut')
    } finally {
      setBusy(false)
    }
  }

  async function handleExport() {
    setBusy(true)
    setError(null)
    setExported(false)
    const data = await Effect.runPromise(
      api.exportAccountData().pipe(Effect.catch(() => Effect.succeed(null))),
    )
    setBusy(false)
    if (!data) {
      setError('export')
      return
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = t.stats.exportFile(formatLocalDate())
    link.click()
    URL.revokeObjectURL(url)
    sounds.select()
    setExported(true)
  }

  async function handleDeleteAccount(event: FormEvent) {
    event.preventDefault()
    if (!deletePassword) {
      setError('passwordMissing')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const response = await authClient.deleteUser({ password: deletePassword })
      if (response.error) {
        sounds.wrong()
        setError(mapAuthError(response.error.code, response.error.message))
        return
      }
      await refreshAccount()
      sounds.tap()
      close()
    } catch {
      sounds.wrong()
      setError('delete')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={user ? t.account.title : t.account.optional}
      className="account-modal"
      close={close}
    >
      {user ? (
        <div className="account-profile">
          <div className="account-identity">
            <div>
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <span className="account-streak-pill">
              <Flame size={16} /> {t.days(streak?.current ?? 0)}
            </span>
          </div>

          <div className="account-mini-stats">
            <div>
              <span>{t.account.dailyRecord}</span>
              <strong>{t.days(streak?.longest ?? 0)}</strong>
            </div>
            <div>
              <span>{t.account.tracked}</span>
              <strong>{stats?.totalAnswers ?? 0}</strong>
            </div>
            <div>
              <span>{t.account.toReview}</span>
              <strong>{stats?.recurringMistakes.length ?? 0}</strong>
            </div>
          </div>

          {error && (
            <p className="account-error" role="alert">
              {t.account.errors[error]}
            </p>
          )}
          {exported && (
            <p className="account-notice" role="status">
              {t.account.exported}
            </p>
          )}

          <div className="account-stack">
            <button
              type="button"
              className="primary"
              onClick={() => {
                sounds.tap()
                close()
                void navigate({ to: '/stats' })
              }}
            >
              <BarChart3 size={18} /> {t.statsAndMistakes}
            </button>
            <div className="actions">
              <button type="button" className="secondary" disabled={busy} onClick={handleExport}>
                <Download size={17} /> {t.account.export}
              </button>
              <button type="button" className="secondary" disabled={busy} onClick={handleSignOut}>
                <LogOut size={17} /> {t.account.signOut}
              </button>
            </div>
          </div>

          <div className="account-danger">
            {!confirmDelete ? (
              <button
                type="button"
                className="danger-link"
                onClick={() => {
                  setConfirmDelete(true)
                  setError(null)
                }}
              >
                <Trash2 size={15} /> {t.account.delete}
              </button>
            ) : (
              <form className="delete-confirm" onSubmit={handleDeleteAccount}>
                <p>{t.account.deleteWarning}</p>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder={t.account.currentPassword}
                  autoComplete="current-password"
                  required
                />
                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setConfirmDelete(false)
                      setDeletePassword('')
                      setError(null)
                    }}
                  >
                    {t.cancel}
                  </button>
                  <button type="submit" className="danger-button" disabled={busy}>
                    <Trash2 size={16} /> {t.account.confirmDelete}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="account-auth">
          <p className="account-lead">{t.account.lead}</p>

          {!backendAvailable && (
            <p className="account-offline" role="status">
              {t.account.offline}
            </p>
          )}

          <div className="account-tabs" role="tablist" aria-label={t.account.tabs}>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => {
                setMode('login')
                setError(null)
                sounds.tap()
              }}
            >
              <LogIn size={16} /> {t.account.signIn}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => {
                setMode('signup')
                setError(null)
                sounds.tap()
              }}
            >
              <UserPlus size={16} /> {t.account.signUp}
            </button>
          </div>

          <form className="account-form" onSubmit={handleAuthSubmit}>
            {mode === 'signup' && (
              <label className="account-field">
                <span>{t.account.name}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder={t.account.nameExample}
                  maxLength={60}
                  required
                />
              </label>
            )}
            <label className="account-field">
              <span>{t.account.email}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder={t.account.emailExample}
                maxLength={160}
                required
              />
            </label>
            <label className="account-field">
              <span>{t.account.password}</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                placeholder={t.account.passwordHint}
                minLength={10}
                maxLength={128}
                required
              />
              {mode === 'signup' && (
                <small className={password.length >= 10 ? 'ok' : ''}>
                  {t.account.passwordLength(password.length)}
                </small>
              )}
            </label>

            {importableCount > 0 && (
              <label className="account-checkbox">
                <input
                  type="checkbox"
                  checked={importCurrent}
                  onChange={(e) => setImportCurrent(e.target.checked)}
                />
                <span>{t.account.import(importableCount)}</span>
              </label>
            )}

            {error && (
              <p className="account-error" role="alert">
                {t.account.errors[error]}
              </p>
            )}

            <button type="submit" className="primary" disabled={busy || !backendAvailable}>
              {mode === 'signup' ? (
                <>
                  <UserPlus size={18} /> {t.account.submitSignUp}
                </>
              ) : (
                <>
                  <LogIn size={18} /> {t.account.submitSignIn}
                </>
              )}
            </button>
          </form>

          <p className="account-security-note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>{t.account.security}</span>
          </p>
        </div>
      )}
    </Modal>
  )
}
