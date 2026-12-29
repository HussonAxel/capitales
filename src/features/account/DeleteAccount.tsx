import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'
import { authClient } from './authClient'
import { mapAuthError, type AccountError } from './errors'

interface Props {
  close: () => void
  setError: (error: AccountError | null) => void
}

export function DeleteAccount({ close, setError }: Props) {
  const { t } = useLanguage()
  const { refreshAccount } = useSession()
  const [confirming, setConfirming] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!password) return setError('passwordMissing')
    setBusy(true)
    setError(null)
    try {
      const response = await authClient.deleteUser({ password })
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

  function toggle(confirming: boolean) {
    setConfirming(confirming)
    setPassword('')
    setError(null)
  }

  if (!confirming) {
    return (
      <button type="button" className="danger-link" onClick={() => toggle(true)}>
        <Trash2 size={15} /> {t.account.delete}
      </button>
    )
  }
  return (
    <form className="delete-confirm" onSubmit={submit}>
      <p>{t.account.deleteWarning}</p>
      <label>
        <span>{t.account.deletePassword}</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t.account.currentPassword}
          autoComplete="current-password"
          required
        />
      </label>
      <div className="actions">
        <button type="button" className="secondary" onClick={() => toggle(false)}>
          {t.cancel}
        </button>
        <button type="submit" className="danger-button" disabled={busy}>
          <Trash2 size={16} /> {t.account.confirmDelete}
        </button>
      </div>
    </form>
  )
}
