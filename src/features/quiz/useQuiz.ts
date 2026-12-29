import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../../app/session'
import {
  advance,
  currentStreak,
  hint,
  isFinished,
  isLastStep,
  navigate,
  respond,
  startGame,
  type Game,
  type Settings,
} from '../../game/quiz'
import { bestTime, recordTime } from '../../game/records'
import { normalizeSettings } from '../../game/share'
import { isTimed, runTime, startClock, stopClock } from '../../game/speedrun'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatLocalDate } from '../../shared/stats'
import { sounds } from '../sound/sounds'

// Temps laissé pour voir la bonne réponse avant la question suivante.
function pauseFor(game: Game) {
  if (isTimed(game)) return 350
  return game.settings.level === 'hard' ? 1800 : 1200
}

// La dernière réponse arrête le chrono et peut battre le record.
function finishRun(game: Game): Game {
  const now = Date.now()
  const finished = stopClock(game, now, bestTime(game.settings))
  if (finished !== game) recordTime(game.settings, runTime(finished, now))
  return finished
}

// Un objet `Settings` demande de confirmer le remplacement de la série en cours.
export type QuizDialog = Settings | 'help' | 'atlas' | 'shortcuts' | 'account' | null

export function useQuiz() {
  const { directory } = useLanguage()
  const { game, setGame, syncAnswer } = useSession()
  const { settings, deck, phase, results } = game
  const [dialog, setDialog] = useState<QuizDialog>(null)
  const [studying, setStudying] = useState(false)
  const [wrongAttempt, setWrongAttempt] = useState(0)
  const [navDirection, setNavDirection] = useState<1 | -1>(1)

  const done = isFinished(game)
  const completed = phase !== 'typing'
  const canGoPrev = !done && !completed && navigate(game, -1) !== game
  const canSkip = !done && !game.recalling && results.length + 1 < deck.length

  // Le chrono part au premier geste, pas à l’affichage de la question.
  const startRun = useCallback(() => setGame((game) => startClock(game, Date.now())), [setGame])

  const next = useCallback(() => {
    setNavDirection(1)
    setStudying(false)
    setGame(advance)
  }, [setGame])

  const go = useCallback(
    (direction: 1 | -1) => {
      const moved = navigate(game, direction)
      if (moved === game) return
      setNavDirection(direction)
      setWrongAttempt(0)
      setGame(startClock(moved, Date.now()))
      sounds.tap()
    },
    [game, setGame],
  )

  const submit = useCallback(
    (value: string | null) => {
      if (completed) return next()
      const started = startClock(game, Date.now())
      const result = respond(started, value, directory)
      if (result === started) return
      setWrongAttempt(result.mistakes)
      setGame(finishRun(result))
      if (result.mistakes) sounds.wrong()
      else if (result.phase === 'revealed') sounds.reveal()
      else sounds.correct(currentStreak(result.results), isLastStep(result))

      // Une question reposée est déjà dans les statistiques, avec son erreur.
      const latest = result.results.at(-1)
      if (result.phase === 'typing' || result.recalling || !latest) return
      syncAnswer({
        placeId: latest.id,
        target: settings.target,
        level: settings.level,
        attempts: latest.attempts,
        revealed: latest.revealed,
        localDate: formatLocalDate(),
      })
    },
    [completed, directory, game, next, setGame, settings, syncAnswer],
  )

  // Un indice tant qu’il en reste, puis la réponse.
  const assist = useCallback(() => {
    const helped = hint(game)
    if (helped === game) return submit(null)
    setWrongAttempt(0)
    setGame(helped)
    sounds.select()
  }, [game, setGame, submit])

  const openMap = useCallback(() => {
    setStudying(completed)
    setDialog('atlas')
    startRun()
    sounds.tap()
  }, [completed, startRun])

  const openShortcuts = useCallback(() => {
    setDialog('shortcuts')
    sounds.tap()
  }, [])

  const study = useCallback(() => setStudying(true), [])
  const resetError = useCallback(() => setWrongAttempt(0), [])

  useEffect(() => {
    if (!wrongAttempt) return
    const id = setTimeout(resetError, 1500)
    return () => clearTimeout(id)
  }, [wrongAttempt, resetError])

  const pause = pauseFor(game)
  // Consulter la carte suspend le passage automatique à la question suivante.
  useEffect(() => {
    if (phase !== 'correct' || dialog || studying) return
    const id = setTimeout(next, pause)
    return () => clearTimeout(id)
  }, [phase, next, dialog, pause, studying])

  function start(settings: Settings) {
    setDialog(null)
    setWrongAttempt(0)
    setStudying(false)
    setNavDirection(1)
    setGame(startGame(settings))
  }

  function change(patch: Partial<Settings>) {
    const proposed = normalizeSettings({ ...settings, ...patch })
    // En speedrun, changer de niveau en route fausserait le record : la série repart.
    if (patch.level && !isTimed(game)) {
      setGame({ ...game, settings: proposed })
      return
    }
    const started =
      game.clock ||
      results.length ||
      game.mistakes ||
      game.review ||
      Object.keys(game.pending).length ||
      Object.keys(game.help).length
    if (started) setDialog(proposed)
    else start(proposed)
  }

  return {
    game,
    dialog,
    setDialog,
    wrongAttempt,
    navDirection,
    done,
    completed,
    canGoPrev,
    canSkip,
    next,
    go,
    submit,
    assist,
    openMap,
    openShortcuts,
    startRun,
    study,
    resetError,
    start,
    change,
  }
}

export type QuizState = ReturnType<typeof useQuiz>
