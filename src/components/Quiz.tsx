import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Check, Eye, Earth, X } from 'lucide-react'
import { motion } from 'motion/react'
import { inRegion } from '../data/places'
import { promptFor } from '../game/answers'
import {
  advance,
  currentPlace,
  currentStreak,
  isFinished,
  navigate,
  respond,
  startGame,
  type Settings,
} from '../game/quiz'
import { sounds } from '../game/sounds'
import { useSession } from '../session'
import { Header, Help, Modal, Progress } from './Controls'
import { Globe } from './Globe'
import { Atlas } from './Atlas'
import { cityFor } from '../data/coordinates'
import { AnswerField } from './AnswerField'

const specialPrompts: Record<string, string> = {
  CH: 'Trouve la ville fédérale',
  NR: 'Trouve le siège du gouvernement',
  PS: 'Trouve la ville associée',
  ZA: 'Trouve une des capitales',
}

export function Quiz() {
  const { game, setGame, persistent } = useSession()
  const { settings, deck, phase, results } = game
  const [dialog, setDialog] = useState<Settings | 'help' | 'atlas' | null>(null)
  const [studying, setStudying] = useState(false)
  const [wrongAttempt, setWrongAttempt] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const done = isFinished(game)
  const next = useCallback(() => {
    setStudying(false)
    setGame(advance)
  }, [setGame])

  const resetError = useCallback(() => setWrongAttempt(0), [])
  useEffect(() => {
    if (!wrongAttempt) return
    const id = setTimeout(resetError, 1500)
    return () => clearTimeout(id)
  }, [wrongAttempt, resetError])

  useEffect(() => {
    if (phase !== 'correct' || dialog || studying) return
    const id = setTimeout(next, settings.level === 'hard' ? 1800 : 1200)
    return () => clearTimeout(id)
  }, [phase, next, dialog, settings.level, studying])

  const focusField = useCallback(() => {
    if (window.matchMedia('(pointer: fine)').matches)
      inputRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!dialog && !done) focusField()
  }, [dialog, phase, deck, game.index, settings, done, focusField])

  if (done) return <Navigate to="/bilan" replace />

  const place = currentPlace(game)
  const prompt = promptFor(settings.target, place)
  const completed = phase !== 'typing'
  const alternative = completed ? results.at(-1)?.alternative : undefined

  const located = completed || settings.level !== 'expert'
  const city = cityFor(place, alternative)
  const openMap = () => {
    setStudying(completed)
    setDialog('atlas')
  }
  const previous = navigate(game, -1)
  const canSkip = results.length + 1 < deck.length

  function go(direction: 1 | -1) {
    setWrongAttempt(0)
    setGame(navigate(game, direction))
    sounds.tap()
  }

  function onSubmit(value: string | null) {
    if (completed) return next()
    const result = respond(game, value)
    if (result === game) return
    setWrongAttempt(result.mistakes)
    setGame(result)
    if (result.mistakes) sounds.wrong()
    else if (result.phase === 'revealed') sounds.reveal()
    else sounds.correct(currentStreak(result.results), result.results.length === deck.length)
  }

  function start(settings: Settings) {
    setDialog(null)
    setWrongAttempt(0)
    setStudying(false)
    setGame(startGame(settings))
  }

  function change(patch: Partial<Settings>) {
    const proposed = { ...settings, ...patch }
    if (patch.level) {
      setGame({ ...game, settings: proposed })
      return
    }
    if (proposed.size === 20 && inRegion(proposed.region).length < 20) proposed.size = 'all'
    if (game.results.length || game.mistakes || game.review || Object.keys(game.pending).length)
      setDialog(proposed)
    else start(proposed)
  }

  return (
    <div className="game" data-phase={wrongAttempt ? 'wrong' : phase}>
      {wrongAttempt > 0 && <div key={wrongAttempt} className="miss-pulse" aria-hidden="true" />}
      <div className="shell">
        <Header settings={settings} change={change} help={() => setDialog('help')} />
        {!persistent && (
          <p className="warning" role="status">
            Sauvegarde locale indisponible
          </p>
        )}
        <main className="stage">
          <section className="question" aria-label="Question en cours">
            <Globe
              focus={located ? { id: place.id, point: city.point } : undefined}
              answered={completed}
              celebrate={phase === 'correct'}
              open={openMap}
              onInteract={completed ? () => setStudying(true) : undefined}
            />
            <div className="question-copy">
              <p className="instruction">
                {settings.target === 'capital'
                  ? (specialPrompts[place.id] ?? 'Trouve la capitale')
                  : 'Trouve le pays'}
                <button
                  className="compact-map"
                  type="button"
                  aria-label="Agrandir la carte"
                  onClick={openMap}
                >
                  <Earth size={16} />
                </button>
              </p>
              <motion.h1
                className="place"
                key={place.id}
                id="question"
                aria-live="polite"
                data-length={prompt.length > 21 ? 'long' : prompt.length > 11 ? 'medium' : 'short'}
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32 }}
              >
                {prompt}
              </motion.h1>
            </div>
            {completed ? (
              <button type="button" className="reveal continue" onClick={next}>
                {results.length === deck.length ? 'Voir le bilan' : 'Suivant'}{' '}
                <ArrowRight size={18} />
              </button>
            ) : (
              <div className="question-actions">
                <button
                  type="button"
                  className="question-nav"
                  aria-label="Question précédente"
                  title="Revenir à la question en attente"
                  disabled={previous === game}
                  onClick={() => go(-1)}
                >
                  <ArrowLeft size={18} />
                  <span>Retour</span>
                </button>
                <button type="button" className="reveal" onClick={() => onSubmit(null)}>
                  <Eye size={18} /> Voir la réponse
                </button>
                <button
                  type="button"
                  className="question-nav"
                  aria-label="Passer la question"
                  title="Passer et y revenir plus tard"
                  disabled={!canSkip}
                  onClick={() => go(1)}
                >
                  <span>Passer</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            )}
          </section>
          <AnswerField
            deck={deck}
            inputRef={inputRef}
            place={place}
            alternative={alternative}
            settings={settings}
            phase={phase}
            submit={onSubmit}
            wrongAttempt={wrongAttempt}
            streak={currentStreak(results)}
            resetError={resetError}
          />
          <div className="sr-only" aria-live="assertive">
            {wrongAttempt
              ? `Essai ${wrongAttempt} incorrect. Réessaie.`
              : completed
                ? `${phase === 'correct' ? 'Bonne réponse' : 'Réponse révélée'}. ${prompt}, ${alternative ?? place[settings.target]}`
                : ''}
          </div>
        </main>
        <Progress game={game} resize={(size) => change({ size })} restart={() => change({})} />
      </div>
      {dialog === 'help' && <Help close={() => setDialog(null)} />}
      {dialog === 'atlas' && (
        <Atlas
          place={located ? place : undefined}
          alternative={alternative}
          hidden={completed ? undefined : settings.target}
          close={() => setDialog(null)}
        />
      )}
      {dialog && typeof dialog === 'object' && (
        <Modal title="Nouvelle série ?" close={() => setDialog(null)}>
          <p>
            Cette série remplacera ta partie en cours. Tu as terminé {results.length} question
            {results.length === 1 ? '' : 's'} sur {deck.length}.
          </p>
          <div className="actions">
            <button type="button" className="secondary" onClick={() => setDialog(null)}>
              <X size={18} /> Annuler
            </button>
            <button type="button" className="primary" onClick={() => start(dialog)}>
              <Check size={18} /> Commencer
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
