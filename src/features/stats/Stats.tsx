import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useSession } from '../../app/session'
import { Brand } from '../../components/Brand'
import { HeaderActions } from '../../components/HeaderActions'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { TargetValue } from '../../shared/schemas'
import { formatLocalDate } from '../../shared/stats'
import { AccountDialog } from '../account/AccountDialog'
import { Atlas } from '../atlas/Atlas'
import { ShortcutsDialog } from '../shortcuts/ShortcutsDialog'
import { usePageHotkeys } from '../shortcuts/usePageHotkeys'
import { ActivityCalendar } from './ActivityCalendar'
import { DataActions } from './DataActions'
import { KeyFigures } from './KeyFigures'
import { MistakesList } from './MistakesList'
import { Practice } from './Practice'
import { SignedOut } from './SignedOut'

type Dialog = { placeId: string } | 'account' | 'shortcuts' | null

export function Stats() {
  const { t, directory } = useLanguage()
  const { game, user, authReady, stats, refreshStats } = useSession()
  const [target, setTarget] = useState<TargetValue>(game.settings.target)
  const [dialog, setDialog] = useState<Dialog>(null)
  const today = formatLocalDate()
  const close = () => setDialog(null)
  usePageHotkeys(!dialog, () => setDialog('shortcuts'))

  useEffect(() => {
    window.scrollTo(0, 0)
    if (user) void refreshStats()
  }, [user, refreshStats])

  const mistakes = useMemo(
    () => (stats?.recurringMistakes ?? []).filter((item) => item.target === target),
    [stats?.recurringMistakes, target],
  )

  return (
    <div className="summary stats-page">
      <div className="summary-inner">
        <header className="top">
          <Link to="/" className="brand-link">
            <Brand />
          </Link>
          <HeaderActions
            openAccount={() => setDialog('account')}
            openShortcuts={() => setDialog('shortcuts')}
            before={
              <Link to="/" className="back-to-game">
                <ArrowLeft size={17} /> {t.backToGame}
              </Link>
            }
          />
        </header>

        <main>
          <div className="stats-hero">
            <div>
              <h1 id="stats-title" tabIndex={-1}>
                {t.stats.title}
              </h1>
              {user && <p className="stats-subtitle">{t.stats.savedFor(user.name)}</p>}
            </div>
          </div>

          {!authReady ? (
            <p className="stats-loading" role="status">
              {t.stats.loading}
            </p>
          ) : !user ? (
            <SignedOut openAccount={() => setDialog('account')} />
          ) : (
            <>
              <KeyFigures stats={stats} />
              <ActivityCalendar history={stats?.dailyHistory} today={today} />
              <Practice target={target} setTarget={setTarget} available={mistakes.length} />
              <MistakesList
                target={target}
                mistakes={mistakes}
                locate={(placeId) => setDialog({ placeId })}
              />
              <DataActions today={today} />
            </>
          )}
        </main>

        {dialog && typeof dialog === 'object' && (
          <Atlas place={directory.byId[dialog.placeId]} close={close} />
        )}
        {dialog === 'account' && <AccountDialog close={close} />}
        {dialog === 'shortcuts' && <ShortcutsDialog close={close} />}
      </div>
    </div>
  )
}
