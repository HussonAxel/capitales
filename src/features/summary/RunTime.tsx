import { Timer, Trophy } from 'lucide-react'
import type { Game } from '../../game/quiz'
import { formatTime, isRecord, isTimed, penalty, runTime } from '../../game/speedrun'
import { useLanguage } from '../../i18n/LanguageProvider'

export function RunTime({ game }: { game: Game }) {
  const { t } = useLanguage()
  const { clock } = game
  if (!isTimed(game) || !clock) return null
  const format = (ms: number) => formatTime(ms, t.speedrun.decimal)
  const added = penalty(game)

  return (
    <div className="run-time">
      <strong>
        <Timer aria-hidden="true" /> {format(runTime(game, clock.startedAt))}
      </strong>
      <p>
        {isRecord(game) ? (
          <span className="run-record">
            <Trophy size={18} aria-hidden="true" />{' '}
            {clock.previousBest === undefined ? t.speedrun.firstTime : t.speedrun.newRecord}
          </span>
        ) : (
          <span>{t.speedrun.best(format(clock.previousBest!))}</span>
        )}
        {added > 0 && <span>{t.speedrun.penalty(added / 1000)}</span>}
      </p>
    </div>
  )
}
