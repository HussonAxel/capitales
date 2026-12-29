import { Layers, Link2, RotateCcw } from 'lucide-react'
import { Picker, type Option } from '../../components/Picker'
import { idsIn } from '../../data/places'
import { currentId, isFinished, type Game, type Settings } from '../../game/quiz'
import { isTimed } from '../../game/speedrun'
import { useLanguage } from '../../i18n/LanguageProvider'
import { sounds } from '../sound/sounds'
import { Chrono } from './Chrono'

export function Progress({
  game,
  resize,
  restart,
  share,
}: {
  game: Game
  resize: (size: Settings['size']) => void
  restart: () => void
  share: () => void
}) {
  const { t } = useLanguage()
  const { deck, settings, results, review } = game
  const total = deck.length
  const answered = new Set(results.map((r) => r.id))
  const current = isFinished(game) || game.phase !== 'typing' ? undefined : currentId(game)
  // Les questions passées, et celles qui reviendront après avoir été révélées.
  const waiting = new Set([...Object.keys(game.pending), ...game.recalls.map(({ id }) => id)])
  const count = idsIn(settings).length
  const sizes: Option<Settings['size']>[] = [
    { value: 10, label: t.progress.questions(10) },
    ...(count > 20 ? [{ value: 20 as const, label: t.progress.questions(20) }] : []),
    { value: 'all', label: t.progress.fullRoundOf(count) },
  ]
  return (
    <footer className="progress-area">
      {review ? (
        <span className="review-label">{t.progress.review}</span>
      ) : (
        <Picker
          title={t.progress.size}
          align="left"
          value={settings.size}
          options={sizes}
          onChange={resize}
        >
          <Layers className="menu-icon" size={19} />
          <span>
            {settings.size === 'all' ? t.progress.fullRound : t.progress.roundOf(settings.size)}
          </span>
        </Picker>
      )}
      {isTimed(game) && <Chrono key={deck.join()} game={game} />}
      <div
        className="progress"
        role="progressbar"
        aria-label={t.progress.label}
        aria-valuenow={results.length}
        aria-valuetext={t.progress.value(results.length, total, waiting.size)}
        aria-valuemin={0}
        aria-valuemax={total}
      >
        {total <= 25 ? (
          deck.map((id) => (
            <span
              key={id}
              className={
                id === current
                  ? 'current'
                  : waiting.has(id)
                    ? 'pending'
                    : answered.has(id)
                      ? 'filled'
                      : ''
              }
            />
          ))
        ) : (
          <span>
            <span className="filled" style={{ width: `${(100 * results.length) / total}%` }} />
          </span>
        )}
      </div>
      <span className="counter" aria-live="polite">
        {results.length} <span>/ {total}</span>
        {waiting.size > 0 && (
          <span className="waiting" title={t.progress.waiting(waiting.size)}>
            {t.progress.waiting(waiting.size)}
          </span>
        )}
      </span>
      <div className="progress-actions">
        {!review && (
          <button
            className="icon-button share-button"
            type="button"
            aria-label={t.share.title}
            title={t.share.title}
            onClick={() => {
              share()
              sounds.tap()
            }}
          >
            <Link2 size={18} strokeWidth={1.9} />
          </button>
        )}
        <button
          className="restart"
          type="button"
          aria-label={t.newRound}
          onClick={() => {
            restart()
            sounds.tap()
          }}
        >
          <RotateCcw size={19} /> <span>{t.newRound}</span>
        </button>
      </div>
    </footer>
  )
}
