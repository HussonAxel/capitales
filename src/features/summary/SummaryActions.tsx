import { Link } from '@tanstack/react-router'
import { ArrowRight, BarChart3, RotateCcw, User } from 'lucide-react'
import { accountsEnabled } from '../../app/features'
import { useSession } from '../../app/session'
import { reviewErrors, startGame } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'

interface Props {
  errors: number
  openAccount: () => void
}

function AccountAction({ openAccount }: { openAccount: () => void }) {
  const { t } = useLanguage()
  const { user } = useSession()
  if (user) {
    return (
      <Link to="/stats" className="secondary link-button" onClick={() => sounds.tap()}>
        <BarChart3 size={19} /> {t.summary.myStats}
      </Link>
    )
  }
  return (
    <button
      type="button"
      className="secondary"
      onClick={() => {
        openAccount()
        sounds.tap()
      }}
    >
      <User size={19} /> {t.summary.save}
    </button>
  )
}

export function SummaryActions({ errors, openAccount }: Props) {
  const { t } = useLanguage()
  const { game, setGame } = useSession()
  return (
    <div className="actions">
      <button
        type="button"
        className={errors ? 'secondary' : 'primary'}
        onClick={() => {
          setGame(startGame(game.settings))
          sounds.tap()
        }}
      >
        {t.newRound} <ArrowRight size={20} />
      </button>
      {errors > 0 && (
        <button
          className="primary"
          type="button"
          onClick={() => {
            setGame(reviewErrors(game))
            sounds.tap()
          }}
        >
          <RotateCcw size={19} /> {t.summary.review(errors)}
        </button>
      )}
      {accountsEnabled && <AccountAction openAccount={openAccount} />}
    </div>
  )
}
