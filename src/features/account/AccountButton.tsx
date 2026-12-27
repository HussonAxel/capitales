import { Link } from '@tanstack/react-router'
import { BarChart3, Flame, User } from 'lucide-react'
import { useSession } from '../../app/session'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

export function AccountButton({ onClick }: { onClick: () => void }) {
  const { t } = useLanguage()
  const { user, streak } = useSession()

  return (
    <>
      {user && (
        <Link
          to="/stats"
          className="stats-pill"
          aria-label={t.statsAndMistakes}
          title={t.header.streak(streak?.current ?? 0)}
          onClick={() => sounds.tap()}
        >
          {(streak?.current ?? 0) > 0 ? (
            <>
              <Flame size={16} />
              <span>{t.header.shortStreak(streak!.current)}</span>
            </>
          ) : (
            <BarChart3 size={18} />
          )}
        </Link>
      )}
      <button
        type="button"
        className={`icon-button account-button ${user ? 'signed-in' : ''}`}
        aria-label={user ? t.header.account(user.name) : t.header.signedOut}
        title={user ? t.header.manageAccount(user.name) : t.account.optional}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          onClick()
          sounds.tap()
        }}
      >
        <User size={22} strokeWidth={1.8} />
      </button>
    </>
  )
}
