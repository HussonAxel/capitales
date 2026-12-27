import { useState } from 'react'
import { Effect } from 'effect'
import { Download, Trash2 } from 'lucide-react'
import { useSession } from '../../app/session'
import { Toast } from '../../components/Toast'
import { useLanguage } from '../../i18n/LanguageProvider'
import { api } from '../account/api'
import { downloadData } from '../account/downloadData'
import { sounds } from '../sound/sounds'

export function DataActions({ today }: { today: string }) {
  const { t } = useLanguage()
  const { stats, refreshStats } = useSession()
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [toast, setToast] = useState<{ tone: 'success' | 'error'; message: string } | null>(null)

  async function exportData() {
    setBusy(true)
    const done = await downloadData(t.stats.exportFile(today))
    setBusy(false)
    if (done) {
      sounds.select()
      setToast({ tone: 'success', message: t.account.exported })
    } else {
      setToast({ tone: 'error', message: t.account.errors.export })
    }
  }

  async function reset() {
    setBusy(true)
    setToast(null)
    const done = await Effect.runPromise(
      api.resetStats().pipe(
        Effect.map((response) => response.ok),
        Effect.catch(() => Effect.succeed(false)),
      ),
    )
    setBusy(false)
    setConfirming(false)
    if (!done) return setToast({ tone: 'error', message: t.stats.resetFailed })
    await refreshStats()
    sounds.tap()
    setToast({ tone: 'success', message: t.stats.resetDone })
  }

  return (
    <>
      <section className="stats-data-actions" aria-label={t.stats.dataLabel}>
        <button type="button" className="secondary" disabled={busy} onClick={exportData}>
          <Download size={17} /> {t.stats.export}
        </button>
        {confirming ? (
          <div className="inline-confirm">
            <span>{t.stats.resetQuestion}</span>
            <button type="button" className="secondary" onClick={() => setConfirming(false)}>
              {t.cancel}
            </button>
            <button type="button" className="danger-button" disabled={busy} onClick={reset}>
              {t.stats.confirm}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="secondary"
            disabled={busy || !stats?.totalAnswers}
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={17} /> {t.stats.reset}
          </button>
        )}
      </section>
      <Toast
        open={toast !== null}
        tone={toast?.tone ?? 'success'}
        message={toast?.message ?? ''}
        onClose={() => setToast(null)}
      />
    </>
  )
}
