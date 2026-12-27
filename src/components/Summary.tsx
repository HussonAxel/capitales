import { useEffect, useState } from 'react'
import { Link, Navigate } from '@tanstack/react-router'
import { useAppHotkeys, useHotkey } from '@tanstack/react-hotkeys'
import { ArrowRight, BarChart3, Check, Earth, Eye, RotateCcw, User } from 'lucide-react'
import { isFinished, needsReview, reviewErrors, startGame, type Result } from '../game/quiz'
import { cityFor } from '../data/coordinates'
import { normalize, promptFor } from '../game/answers'
import { useLanguage } from '../language'
import { useSession } from '../session'
import { sounds } from '../game/sounds'
import { AccountButton, Brand, LanguagePicker, ShortcutsButton, SoundButton } from './Controls'
import { AccountDialog } from './AccountDialog'
import { Atlas } from './Atlas'
import { ShortcutsDialog } from './ShortcutsDialog'

export function Summary() {
  const { t, language, directory } = useLanguage()
  const { game, setGame, user } = useSession()
  const [selected, setSelected] = useState<Result | null>(null)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showAccount, setShowAccount] = useState(false)
  const hotkeys = useAppHotkeys()
  const { settings, results, review } = game
  const errors = results.filter(needsReview)
  const total = results.length
  const score = total - errors.length
  const finished = isFinished(game)

  useHotkey(
    hotkeys['sound.toggle'],
    () => {
      sounds.toggle()
    },
    { enabled: finished && !selected && !showShortcuts && !showAccount },
  )

  useHotkey(
    hotkeys['shortcuts.open'],
    () => {
      setShowShortcuts(true)
      sounds.tap()
    },
    { enabled: finished && !selected && !showShortcuts && !showAccount },
  )

  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('bilan')?.focus({ preventScroll: true })
  }, [])

  if (!finished) return <Navigate to="/" replace />
  return (
    <div className="summary">
      <div className="summary-inner">
        <header className="top">
          <Brand />
          <div className="header-actions">
            <span>
              {t.regions[settings.region]} · {t.levels[settings.level]}
            </span>
            <LanguagePicker />
            <AccountButton onClick={() => setShowAccount(true)} />
            <ShortcutsButton onClick={() => setShowShortcuts(true)} />
            <SoundButton />
          </div>
        </header>
        <main>
          <h1 id="bilan" tabIndex={-1}>
            {review ? t.summary.reviewDone : t.summary.roundDone}
          </h1>
          <div className="score">
            <div>
              <strong>
                {score}
                <span> / {total}</span>
              </strong>
              <p>{t.summary.firstTry(score)}</p>
            </div>
            <div className="actions">
              <button
                type="button"
                className={errors.length ? 'secondary' : 'primary'}
                onClick={() => {
                  setGame(startGame(settings))
                  sounds.tap()
                }}
              >
                {t.newRound} <ArrowRight size={20} />
              </button>
              {!!errors.length && (
                <button
                  className="primary"
                  type="button"
                  onClick={() => {
                    setGame(reviewErrors(game))
                    sounds.tap()
                  }}
                >
                  <RotateCcw size={19} /> {t.summary.review(errors.length)}
                </button>
              )}
              {user ? (
                <Link to="/stats" className="secondary link-button" onClick={() => sounds.tap()}>
                  <BarChart3 size={19} /> {t.summary.myStats}
                </Link>
              ) : (
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setShowAccount(true)
                    sounds.tap()
                  }}
                >
                  <User size={19} /> {t.summary.save}
                </button>
              )}
            </div>
          </div>
          <section aria-label={t.summary.details}>
            <h2>{errors.length ? t.summary.toReview : t.summary.perfect}</h2>
            {[...errors, ...results.filter((result) => !needsReview(result))].map(
              (result, index) => {
                const place = directory.byId[result.id]
                const answer = place[settings.target]
                // Un autre siège du pouvoir (Le Cap) se traduit. Une variante donnée dans
                // l’autre langue peut y être le nom affiché : inutile de la répéter.
                const seat = cityFor(place, language, result.alternative).city
                const given = seat === place.capital ? result.alternative : seat
                const variant = given && normalize(given) !== normalize(answer) && given
                return (
                  <div key={place.id}>
                    {index === errors.length && index !== 0 && <h2>{t.summary.firstTryTitle}</h2>}
                    <div className="result">
                      <div className="result-pair">
                        <span>{promptFor(settings.target, place)}</span>
                        <ArrowRight size={18} />
                        <strong>{answer}</strong>
                        {variant && <span className="variant">({variant})</span>}
                      </div>
                      <div className="status">
                        {result.revealed ? (
                          <>
                            <Eye size={18} /> {t.summary.revealed}
                          </>
                        ) : (
                          <>
                            <Check size={18} /> {t.summary.attempts(result.attempts)}
                          </>
                        )}
                        <button
                          type="button"
                          className="show-place"
                          aria-label={t.locate(place.country)}
                          onClick={() => {
                            sounds.tap()
                            setSelected(result)
                          }}
                        >
                          <Earth size={17} /> {t.map}
                        </button>
                      </div>
                      {place.note && <small>{place.note}</small>}
                    </div>
                  </div>
                )
              },
            )}
          </section>
        </main>
        {selected && (
          <Atlas
            place={directory.byId[selected.id]}
            alternative={selected.alternative}
            close={() => setSelected(null)}
          />
        )}
        {showShortcuts && <ShortcutsDialog close={() => setShowShortcuts(false)} />}
        {showAccount && <AccountDialog close={() => setShowAccount(false)} />}
      </div>
    </div>
  )
}
