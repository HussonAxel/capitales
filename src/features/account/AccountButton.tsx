import { Link } from '@tanstack/react-router'
import { BarChart3, Flame, User } from 'lucide-react'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

export function AccountButton({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage()
  const { user, streak } = useSession()

  if (!user) {
    return (
      <button
        type="button"
        className="icon-button account-button"
        aria-label={t.header.signedOut}
        title={t.account.optional}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          onClick()
          sounds.tap()
        }}
      >
        <User size={20} strokeWidth={1.85} />
      </button>
    )
  }

  const hasStreak = (streak?.current ?? 0) > 0
  return (
    <div className="account-group">
      <Link
        to="/stats"
        className={`stats-pill ${hasStreak ? 'has-streak' : 'icon-only'}`}
        aria-label={t.statsAndMistakes}
        title={t.header.streak(streak?.current ?? 0)}
        onClick={() => sounds.tap()}
      >
        {hasStreak ? (
          <>
            <Flame size={15} className="streak-flame" />
            <span>{t.header.shortStreak(streak!.current)}</span>
          </>
        ) : (
          <BarChart3 size={18} strokeWidth={1.9} />
        )}
      </Link>
      <span className="account-group-sep" aria-hidden="true" />
      <button
        type="button"
        className="icon-button account-button signed-in"
        aria-label={t.header.account(user.name)}
        title={t.header.manageAccount(user.name)}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          onClick()
          sounds.tap()
        }}
      >
        <User size={19} strokeWidth={1.9} />
      </button>
    </div>
  )
}
