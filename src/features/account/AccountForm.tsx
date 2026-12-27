import { useState, type FormEvent } from 'react'
import { LogIn, ShieldCheck, UserPlus } from 'lucide-react'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatLocalDate } from '../../shared/stats'
import { sounds } from '../sound/sounds'
import { authClient } from './authClient'
import { ErrorMessage } from './ErrorMessage'
import { mapAuthError, type AccountError } from './errors'
import { Field } from './Field'

export function AccountForm({ close }: { close: () => void }) {
  const { t } = useLanguage()
  const { game, backendAvailable, refreshAccount, syncBatch } = useSession()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [importCurrent, setImportCurrent] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AccountError | null>(null)
  const signup = mode === 'signup'
  const { settings, results } = game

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

  async function submit(event: FormEvent) {
    event.preventDefault()
    const account = { email: email.trim(), password }
    const trimmedName = name.trim()
    if (!account.email) return setError('emailMissing')
    if (signup && trimmedName.length < 2) return setError('nameShort')
    if (password.length < 10) return setError('passwordShort')

    setError(null)
    setBusy(true)
    try {
      const response = signup
        ? await authClient.signUp.email({ ...account, name: trimmedName })
        : await authClient.signIn.email(account)
      if (response.error) {
        sounds.wrong()
        setError(mapAuthError(response.error.code, response.error.message))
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

  function tab(value: typeof mode, Icon: typeof LogIn, label: string) {
    return (
      <button
        type="button"
        role="tab"
        aria-selected={mode === value}
        className={mode === value ? 'active' : ''}
        onClick={() => {
          setMode(value)
          setError(null)
          sounds.tap()
        }}
      >
        <Icon size={16} /> {label}
      </button>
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

      <form className="account-form" onSubmit={submit}>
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
        <button type="submit" className="primary" disabled={busy || !backendAvailable}>
          {signup ? <UserPlus size={18} /> : <LogIn size={18} />}{' '}
          {signup ? t.account.submitSignUp : t.account.submitSignIn}
        </button>
      </form>

      <p className="account-security-note">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>{t.account.security}</span>
      </p>
    </div>
  )
}
