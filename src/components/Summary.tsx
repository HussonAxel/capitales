import { useEffect, useState } from 'react'
import { Navigate } from '@tanstack/react-router'
import { ArrowRight, Check, Earth, Eye, RotateCcw } from 'lucide-react'
import { placeById, regions } from '../data/places'
import { isFinished, levels, needsReview, reviewErrors, startGame, type Result } from '../game/quiz'
import { promptFor } from '../game/answers'
import { useSession } from '../session'
import { sounds } from '../game/sounds'
import { Brand, SoundButton } from './Controls'
import { Atlas } from './Atlas'

export function Summary() {
  const { game, setGame } = useSession()
  const [selected, setSelected] = useState<Result | null>(null)
  const { settings, results, review } = game
  const errors = results.filter(needsReview)
  const total = results.length
  const score = total - errors.length

  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('bilan')?.focus({ preventScroll: true })
  }, [])

  if (!isFinished(game)) return <Navigate to="/" replace />
  return (
    <div className="summary">
      <div className="summary-inner">
        <header className="top">
          <Brand />
          <div className="header-actions">
            <span>
              {regions[settings.region]} · {levels[settings.level]}
            </span>
            <SoundButton />
          </div>
        </header>
        <main>
          <h1 id="bilan" tabIndex={-1}>
            {review ? 'Révision terminée' : 'Série terminée'}
          </h1>
          <div className="score">
            <div>
              <strong>
                {score}
                <span> / {total}</span>
              </strong>
              <p>{score === 1 ? 'bonne réponse' : 'bonnes réponses'} du premier coup</p>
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
                Nouvelle série <ArrowRight size={20} />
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
                  <RotateCcw size={19} /> Revoir{' '}
                  {errors.length === 1 ? 'mon erreur' : 'mes erreurs'} ({errors.length})
                </button>
              )}
            </div>
          </div>
          <section aria-label="Détail des réponses">
            <h2>{errors.length ? 'À revoir' : 'Tout juste !'}</h2>
            {[...errors, ...results.filter((result) => !needsReview(result))].map(
              (result, index) => {
                const place = placeById[result.id]
                return (
                  <div key={place.id}>
                    {index === errors.length && index !== 0 && <h2>Du premier coup</h2>}
                    <div className="result">
                      <div className="result-pair">
                        <span>{promptFor(settings.target, place)}</span>
                        <ArrowRight size={18} />
                        <strong>{place[settings.target]}</strong>
                        {result.alternative && (
                          <span className="variant">({result.alternative})</span>
                        )}
                      </div>
                      <div className="status">
                        {result.revealed ? (
                          <>
                            <Eye size={18} /> Révélée
                          </>
                        ) : (
                          <>
                            <Check size={18} /> {result.attempts} essai
                            {result.attempts > 1 ? 's' : ''}
                          </>
                        )}
                        <button
                          type="button"
                          className="show-place"
                          aria-label={`Localiser ${place.country}`}
                          onClick={() => setSelected(result)}
                        >
                          <Earth size={17} /> Carte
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
            place={placeById[selected.id]}
            alternative={selected.alternative}
            close={() => setSelected(null)}
          />
        )}
      </div>
    </div>
  )
}
