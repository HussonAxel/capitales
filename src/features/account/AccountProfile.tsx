import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { BarChart3, Download, Flame, LogOut } from 'lucide-react'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatLocalDate } from '../../shared/stats'
import { sounds } from '../sound/sounds'
import { authClient, type AccountUser } from './authClient'
import { DeleteAccount } from './DeleteAccount'
import { downloadData } from './downloadData'
import { ErrorMessage } from './ErrorMessage'
import type { AccountError } from './errors'

export function AccountProfile({ user, close }: { user: AccountUser; close: () => void }) {
  const { t } = useLanguage()
  const { streak, stats, refreshAccount } = useSession()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<AccountError | null>(null)
  const [exported, setExported] = useState(false)

  async function signOut() {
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

  async function exportData() {
    setBusy(true)
    setError(null)
    setExported(false)
    const done = await downloadData(t.stats.exportFile(formatLocalDate()))
    setBusy(false)
    if (!done) return setError('export')
    sounds.select()
    setExported(true)
  }

  return (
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

      <ErrorMessage error={error} />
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
          <button type="button" className="secondary" disabled={busy} onClick={exportData}>
            <Download size={17} /> {t.account.export}
          </button>
          <button type="button" className="secondary" disabled={busy} onClick={signOut}>
            <LogOut size={17} /> {t.account.signOut}
          </button>
        </div>
      </div>

      <div className="account-danger">
        <DeleteAccount close={close} setError={setError} />
      </div>
    </div>
  )
}
