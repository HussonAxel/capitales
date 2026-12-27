import { useEffect, useState, type FormEvent } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, CheckCircle2, KeyRound, LogIn, ShieldAlert } from 'lucide-react'
import { useSession } from '../../app/session'
import { Brand } from '../../components/Brand'
import { HeaderActions } from '../../components/HeaderActions'
import { useLanguage } from '../../i18n/LanguageProvider'
import { ShortcutsDialog } from '../shortcuts/ShortcutsDialog'
import { usePageHotkeys } from '../shortcuts/usePageHotkeys'
import { sounds } from '../sound/sounds'
import { AccountDialog } from './AccountDialog'
import type { AccountFormInitialMode } from './AccountForm'
import { authClient } from './authClient'
import { ErrorMessage } from './ErrorMessage'
import { mapAuthError, type AccountError } from './errors'
import { Field } from './Field'

type Dialog = { kind: 'account'; mode: AccountFormInitialMode } | 'shortcuts' | null

function readResetParams(): { token: string | null; urlError: string | null } {
  if (typeof window === 'undefined') return { token: null, urlError: null }
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')?.trim() || null
  const urlError = params.get('error')?.trim() || null
  return { token, urlError }
}

export function ResetPassword() {
  const { t } = useLanguage()
  const { backendAvailable, refreshAccount } = useSession()
  const [initial] = useState(readResetParams)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [invalidToken, setInvalidToken] = useState(Boolean(initial.urlError || !initial.token))
  const [error, setError] = useState<AccountError | null>(null)
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)
  usePageHotkeys(!dialog, () => setDialog('shortcuts'))

  // Retire le jeton de la barre d’adresse dès qu’il est lu en mémoire.
  useEffect(() => {
    window.scrollTo(0, 0)
    if (window.location.search) {
      window.history.replaceState({}, '', '/reset-password')
    }
  }, [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!initial.token) {
      setInvalidToken(true)
      return
    }
    if (password.length < 10) return setError('passwordShort')
    if (password.length > 128) return setError('passwordLong')
    if (password !== confirm) return setError('passwordMismatch')

    setError(null)
    setBusy(true)
    try {
      const response = await authClient.resetPassword({
        newPassword: password,
        token: initial.token,
      })
      if (response.error) {
        sounds.wrong()
        const mapped = mapAuthError(response.error.code, response.error.message)
        setError(mapped)
        if (mapped === 'tokenInvalid' || mapped === 'tokenExpired') {
          setInvalidToken(true)
        }
        return
      }
      await refreshAccount()
      sounds.select()
      setDone(true)
    } catch {
      sounds.wrong()
      setError('unreachable')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="summary stats-page">
      <div className="summary-inner">
        <header className="top">
          <Link to="/" className="brand-link">
            <Brand />
          </Link>
          <HeaderActions
            openAccount={() => setDialog({ kind: 'account', mode: 'login' })}
            openShortcuts={() => setDialog('shortcuts')}
            before={
              <Link to="/" className="back-to-game">
                <ArrowLeft size={17} /> {t.backToGame}
              </Link>
            }
          />
        </header>

        <main>
          <section className="stats-empty-card reset-card">
            {done ? (
              <>
                <CheckCircle2 size={34} className="reset-icon-ok" aria-hidden="true" />
                <h1>{t.account.resetSuccessTitle}</h1>
                <p>{t.account.resetSuccessText}</p>
                <div className="actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      sounds.tap()
                      setDialog({ kind: 'account', mode: 'login' })
                    }}
                  >
                    <LogIn size={18} /> {t.account.submitSignIn}
                  </button>
                  <Link to="/" className="secondary link-button">
                    <ArrowLeft size={18} /> {t.backToGame}
                  </Link>
                </div>
              </>
            ) : invalidToken ? (
              <>
                <ShieldAlert size={34} className="reset-icon-warn" aria-hidden="true" />
                <h1>{t.account.resetInvalidTitle}</h1>
                <p>{t.account.resetInvalidText}</p>
                <div className="actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      sounds.tap()
                      setDialog({ kind: 'account', mode: 'forgot' })
                    }}
                  >
                    <KeyRound size={18} /> {t.account.requestNewLink}
                  </button>
                  <Link to="/" className="secondary link-button">
                    <ArrowLeft size={18} /> {t.backToGame}
                  </Link>
                </div>
              </>
            ) : (
              <>
                <KeyRound size={32} aria-hidden="true" />
                <h1>{t.account.resetTitle}</h1>
                <p>{t.account.resetLead}</p>
                <form className="account-form" onSubmit={submit}>
                  <Field
                    label={t.account.newPassword}
                    type="password"
                    value={password}
                    update={setPassword}
                    autoComplete="new-password"
                    placeholder={t.account.passwordHint}
                    minLength={10}
                    maxLength={128}
                  >
                    <small className={password.length >= 10 ? 'ok' : ''}>
                      {t.account.passwordLength(password.length)}
                    </small>
                  </Field>
                  <Field
                    label={t.account.confirmPassword}
                    type="password"
                    value={confirm}
                    update={setConfirm}
                    autoComplete="new-password"
                    placeholder={t.account.passwordHint}
                    minLength={10}
                    maxLength={128}
                  />
                  <ErrorMessage error={error} />
                  <button type="submit" className="primary" disabled={busy || !backendAvailable}>
                    <KeyRound size={18} /> {t.account.resetSubmit}
                  </button>
                </form>
              </>
            )}
          </section>
        </main>

        {dialog && typeof dialog === 'object' && (
          <AccountDialog close={close} initialMode={dialog.mode} />
        )}
        {dialog === 'shortcuts' && <ShortcutsDialog close={close} />}
      </div>
    </div>
  )
}
