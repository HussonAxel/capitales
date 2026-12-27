import { useEffect, useState } from 'react'
import { Navigate } from '@tanstack/react-router'
import { accountsEnabled } from '../../app/features'
import { useSession } from '../../app/session'
import { Brand } from '../../components/Brand'
import { HeaderActions } from '../../components/HeaderActions'
import { isFinished, needsReview, type Result } from '../../game/quiz'
import { isTimed } from '../../game/speedrun'
import { useLanguage } from '../../i18n/LanguageProvider'
import { AccountDialog } from '../account/AccountDialog'
import { Atlas } from '../atlas/Atlas'
import { ShortcutsDialog } from '../shortcuts/ShortcutsDialog'
import { usePageHotkeys } from '../shortcuts/usePageHotkeys'
import { ResultRow } from './ResultRow'
import { RunTime } from './RunTime'
import { SummaryActions } from './SummaryActions'

export function Summary() {
  const { t, directory } = useLanguage()
  const { game } = useSession()
  const [dialog, setDialog] = useState<Result | 'shortcuts' | 'account' | null>(null)
  const { settings, results, review } = game
  const errors = results.filter(needsReview)
  const clean = results.filter((result) => !needsReview(result))
  const finished = isFinished(game)
  const close = () => setDialog(null)
  usePageHotkeys(finished && !dialog, () => setDialog('shortcuts'))

  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('bilan')?.focus({ preventScroll: true })
  }, [])

  if (!finished) return <Navigate to="/" replace />

  const row = (result: Result) => (
    <ResultRow
      key={result.id}
      result={result}
      target={settings.target}
      locate={() => setDialog(result)}
    />
  )
  return (
    <div className="summary">
      <div className="summary-inner">
        <header className="top">
          <Brand />
          <HeaderActions
            openAccount={() => setDialog('account')}
            openShortcuts={() => setDialog('shortcuts')}
            before={
              <span>
                {t.regions[settings.region]} · {t.levels[settings.level]}
                {isTimed(game) && ` · ${t.speedrun.name}`}
              </span>
            }
          />
        </header>
        <main>
          <h1 id="bilan" tabIndex={-1}>
            {review ? t.summary.reviewDone : t.summary.roundDone}
          </h1>
          <div className="score">
            <div>
              <strong>
                {clean.length}
                <span> / {results.length}</span>
              </strong>
              <p>{t.summary.firstTry(clean.length)}</p>
            </div>
            <RunTime game={game} />
            <SummaryActions errors={errors.length} openAccount={() => setDialog('account')} />
          </div>
          <section aria-label={t.summary.details}>
            <h2>{errors.length ? t.summary.toReview : t.summary.perfect}</h2>
            {errors.map(row)}
            {errors.length > 0 && clean.length > 0 && <h2>{t.summary.firstTryTitle}</h2>}
            {clean.map(row)}
          </section>
        </main>
        {dialog && typeof dialog === 'object' && (
          <Atlas place={directory.byId[dialog.id]} alternative={dialog.alternative} close={close} />
        )}
        {dialog === 'shortcuts' && <ShortcutsDialog close={close} />}
        {accountsEnabled && dialog === 'account' && <AccountDialog close={close} />}
      </div>
    </div>
  )
}
