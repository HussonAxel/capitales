import { useState, type FormEvent } from 'react'
import { ArrowLeft, KeyRound, LogIn, Mail, Send, ShieldCheck, UserPlus } from 'lucide-react'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatLocalDate } from '../../shared/stats'
import { sounds } from '../sound/sounds'
import { authClient } from './authClient'
import { Benefits } from './Benefits'
import { ErrorMessage } from './ErrorMessage'
import { mapAuthError, type AccountError } from './errors'
import { Field } from './Field'

export const PENDING_IMPORT_KEY = 'meridien:importOnVerify'

export type AccountFormInitialMode = 'login' | 'signup' | 'forgot'
type Mode = AccountFormInitialMode | 'verifyPending'

export function AccountForm({
  close,
  initialMode = 'login',
}: {
  close: () => void
  initialMode?: AccountFormInitialMode
}) {
  const { t, language } = useLanguage()
  const { game, backendAvailable, emailEnabled, refreshAccount, syncBatch } = useSession()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [importCurrent, setImportCurrent] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AccountError | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const signup = mode === 'signup'
  const { settings, results } = game
  const languageHeaders = { 'x-capitule-language': language }

  function importResults() {
    const localDate = formatLocalDate()
    return syncBatch(
      results.map(({ id, attempts, revealed }) => ({
        placeId: id,
        target: settings.target,
        level: settings.level,
        attempts,
        revealed,
        localDate,
      })),
    )
  }

  function switchMode(next: Mode) {
    setMode(next)
    setError(null)
    setNotice(null)
    sounds.tap()
  }

  async function resendVerification() {
    const trimmedEmail = email.trim()
    if (!trimmedEmail) return setError('emailMissing')
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const response = await authClient.sendVerificationEmail({
        email: trimmedEmail,
        callbackURL: '/?verified=1',
        fetchOptions: { headers: languageHeaders },
      })
      if (response.error) {
        sounds.wrong()
        setError(mapAuthError(response.error.code, response.error.message))
        return
      }
      sounds.select()
      setNotice(t.account.resendSent)
    } catch {
      sounds.wrong()
      setError('unreachable')
    } finally {
      setBusy(false)
    }
  }

  async function submitForgot(event: FormEvent) {
    event.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) return setError('emailMissing')
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const response = await authClient.requestPasswordReset({
        email: trimmedEmail,
        redirectTo: `${window.location.origin}/reset-password`,
        fetchOptions: { headers: languageHeaders },
      })
      if (response.error) {
        sounds.wrong()
        setError(mapAuthError(response.error.code, response.error.message))
        return
      }
      sounds.select()
      setNotice(t.account.forgotSent)
    } catch {
      sounds.wrong()
      setError('unreachable')
    } finally {
      setBusy(false)
    }
  }

  async function submitAuth(event: FormEvent) {
    event.preventDefault()
    const account = { email: email.trim(), password }
    const trimmedName = name.trim()
    if (!account.email) return setError('emailMissing')
    if (signup && trimmedName.length < 2) return setError('nameShort')
    if (password.length < 10) return setError('passwordShort')

    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const response = signup
        ? await authClient.signUp.email({
            ...account,
            name: trimmedName,
            callbackURL: '/?verified=1',
            fetchOptions: { headers: languageHeaders },
          })
        : await authClient.signIn.email(account)
      if (response.error) {
        sounds.wrong()
        setError(mapAuthError(response.error.code, response.error.message))
        return
      }
      if (signup && !response.data?.token) {
        if (importCurrent && results.length > 0) {
          try {
            sessionStorage.setItem(PENDING_IMPORT_KEY, '1')
          } catch {
            // Mode navigation privée restrictif : on ignore.
          }
        }
        sounds.select()
        setMode('verifyPending')
        return
      }
      await refreshAccount()
      if (importCurrent) await importResults()
      sounds.select()
      close()
    } catch {
      sounds.wrong()
      setError('unreachable')
    } finally {
      setBusy(false)
    }
  }

  function tab(value: 'login' | 'signup', Icon: typeof LogIn, label: string) {
    return (
      <button
        type="button"
        role="tab"
        aria-selected={mode === value}
        className={mode === value ? 'active' : ''}
        onClick={() => switchMode(value)}
      >
        <Icon size={16} /> {label}
      </button>
    )
  }

  if (mode === 'verifyPending') {
    return (
      <div className="account-auth">
        <div className="account-verify-box">
          <Mail size={26} aria-hidden="true" />
          <h3>{t.account.verifyTitle}</h3>
          <p>
            {t.account.verifyLead} <strong>{email.trim()}</strong>.
          </p>
          <p>{t.account.verifyAction}</p>
          <p className="account-verify-hint">{t.account.verifyHint}</p>
        </div>

        <ErrorMessage error={error} />
        {notice && (
          <p className="account-notice" role="status">
            {notice}
          </p>
        )}

        <div className="account-stack">
          <button
            type="button"
            className="secondary"
            disabled={busy || !backendAvailable}
            onClick={resendVerification}
          >
            <Send size={16} /> {t.account.resendVerification}
          </button>
          <button
            type="button"
            className="account-text-link account-back-link"
            onClick={() => switchMode('login')}
          >
            <ArrowLeft size={15} /> {t.account.backToSignIn}
          </button>
        </div>
      </div>
    )
  }

  if (mode === 'forgot') {
    return (
      <div className="account-auth">
        <h3 className="account-title">{t.account.forgotTitle}</h3>
        <p className="account-lead">{t.account.forgotLead}</p>
        {!backendAvailable && (
          <p className="account-offline" role="status">
            {t.account.offline}
          </p>
        )}

        <form className="account-form" onSubmit={submitForgot}>
          <Field
            label={t.account.email}
            type="email"
            value={email}
            update={setEmail}
            autoComplete="email"
            placeholder={t.account.emailExample}
            maxLength={160}
          />
          <ErrorMessage error={error} />
          {notice && (
            <p className="account-notice" role="status">
              {notice}
            </p>
          )}
          <button type="submit" className="primary" disabled={busy || !backendAvailable}>
            <KeyRound size={17} /> {t.account.forgotSubmit}
          </button>
          <button
            type="button"
            className="account-text-link account-back-link"
            onClick={() => switchMode('login')}
          >
            <ArrowLeft size={15} /> {t.account.backToSignIn}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="account-auth">
      <p className="account-lead">{t.account.lead}</p>
      {!backendAvailable && (
        <p className="account-offline" role="status">
          {t.account.offline}
        </p>
      )}

      <div className="account-tabs" role="tablist" aria-label={t.account.tabs}>
        {tab('login', LogIn, t.account.signIn)}
        {tab('signup', UserPlus, t.account.signUp)}
      </div>
      {signup && <Benefits />}

      <form className="account-form" onSubmit={submitAuth}>
        {signup && (
          <Field
            label={t.account.name}
            type="text"
            value={name}
            update={setName}
            autoComplete="name"
            placeholder={t.account.nameExample}
            maxLength={60}
          />
        )}
        <Field
          label={t.account.email}
          type="email"
          value={email}
          update={setEmail}
          autoComplete="email"
          placeholder={t.account.emailExample}
          maxLength={160}
        />
        <Field
          label={t.account.password}
          type="password"
          value={password}
          update={setPassword}
          autoComplete={signup ? 'new-password' : 'current-password'}
          placeholder={t.account.passwordHint}
          minLength={10}
          maxLength={128}
        >
          {signup && (
            <small className={password.length >= 10 ? 'ok' : ''}>
              {t.account.passwordLength(password.length)}
            </small>
          )}
        </Field>

        {!signup && emailEnabled && (
          <div className="account-link-row">
            <button
              type="button"
              className="account-text-link"
              onClick={() => switchMode('forgot')}
            >
              {t.account.forgotPassword}
            </button>
          </div>
        )}

        {results.length > 0 && (
          <label className="account-checkbox">
            <input
              type="checkbox"
              checked={importCurrent}
              onChange={(e) => setImportCurrent(e.target.checked)}
            />
            <span>{t.account.import(results.length)}</span>
          </label>
        )}

        <ErrorMessage error={error} />
        {notice && (
          <p className="account-notice" role="status">
            {notice}
          </p>
        )}
        {error === 'emailNotVerified' && emailEnabled && (
          <button
            type="button"
            className="secondary"
            disabled={busy || !backendAvailable}
            onClick={resendVerification}
          >
            <Send size={16} /> {t.account.resendVerification}
          </button>
        )}

        <button type="submit" className="primary" disabled={busy || !backendAvailable}>
          {signup ? <UserPlus size={18} /> : <LogIn size={18} />}{' '}
          {signup ? t.account.submitSignUp : t.account.submitSignIn}
        </button>
      </form>

      <p className="account-security-note">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>{t.account.security}</span>
      </p>
    </div>
  )
}
