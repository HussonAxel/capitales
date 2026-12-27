import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate } from '@tanstack/react-router'
import { ArrowRight, Check, Eye, X } from 'lucide-react'
import { motion } from 'motion/react'
import { inRegion } from '../data/places'
import { promptFor } from '../game/answers'
import { advance, currentPlace, isFinished, respond, startGame, type Settings } from '../game/quiz'
import { useSession } from '../session'
import { Header, Help, Modal, Progress } from './Controls'
import { Globe } from './Globe'
import { AnswerField } from './AnswerField'

export function Quiz() {
  const { game, setGame, persistent } = useSession()
  const { settings, deck, phase, results } = game
  const [dialog, setDialog] = useState<Settings | 'help' | null>(null)
  const [wrong, setWrong] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const done = isFinished(game)
  const next = useCallback(() => setGame(advance), [setGame])

  const resetError = useCallback(() => setWrong(false), [])
  useEffect(() => {
    if (!wrong) return
    const id = setTimeout(resetError, 1500)
    return () => clearTimeout(id)
  }, [wrong, game.mistakes, resetError])

  useEffect(() => {
    if (phase !== 'correct' || dialog) return
    const id = setTimeout(next, settings.level === 'hard' ? 1800 : 1200)
    return () => clearTimeout(id)
  }, [phase, next, dialog, settings.level])

  const focusField = useCallback(() => {
    if (window.matchMedia('(pointer: fine)').matches)
      inputRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!dialog && !done) focusField()
  }, [dialog, phase, deck, settings, done, focusField])

  if (done) return <Navigate to="/bilan" replace />

  const place = currentPlace(game)
  const prompt = promptFor(settings.target, place)
  const completed = phase !== 'typing'
  const step = results.length - Number(completed)
  const alternative = completed ? results.at(-1)?.alternative : undefined

  function onSubmit(value: string | null) {
    if (completed) return next()
    const result = respond(game, value)
    setWrong(result.mistakes > game.mistakes)
    setGame(result)
  }

  function start(settings: Settings) {
    setDialog(null)
    setWrong(false)
    setGame(startGame(settings))
  }

  function change(patch: Partial<Settings>) {
    const proposed = { ...settings, ...patch }
    if (patch.level) {
      setGame({ ...game, settings: proposed })
      return
    }
    if (proposed.size === 20 && inRegion(proposed.region).length < 20) proposed.size = 'all'
    if (game.results.length || game.mistakes || game.review) setDialog(proposed)
    else start(proposed)
  }

  return (
    <div className="game" data-phase={wrong ? 'wrong' : phase}>
      <div className="shell">
        <Header settings={settings} change={change} help={() => setDialog('help')} />
        {!persistent && (
          <p className="warning" role="status">
            Sauvegarde locale indisponible
          </p>
        )}
        <main className="stage">
          <section className="question" aria-label="Question en cours">
            <Globe step={step} />
            <div className="question-copy">
              <p className="instruction">
                {settings.target === 'capital' ? 'Trouve la capitale' : 'Trouve le pays'}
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
              <button type="button" className="reveal" onClick={() => onSubmit(null)}>
                <Eye size={18} /> Voir la réponse
              </button>
            )}
          </section>
          <AnswerField
            inputRef={inputRef}
            place={place}
            alternative={alternative}
            settings={settings}
            phase={phase}
            submit={onSubmit}
            wrong={wrong}
            resetError={resetError}
          />
          <div className="sr-only" aria-live="assertive">
            {wrong
              ? 'Réponse incorrecte, réessaie.'
              : completed
                ? `${phase === 'correct' ? 'Bonne réponse' : 'Réponse révélée'}. ${prompt}, ${alternative ?? place[settings.target]}`
                : ''}
          </div>
        </main>
        <Progress game={game} resize={(size) => change({ size })} restart={() => change({})} />
      </div>
      {dialog === 'help' && <Help close={() => setDialog(null)} />}
      {dialog && dialog !== 'help' && (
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
