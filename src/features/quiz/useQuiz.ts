import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../../app/session'
import { idsIn } from '../../data/places'
import {
  advance,
  currentStreak,
  isFinished,
  navigate,
  respond,
  startGame,
  type Settings,
} from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatLocalDate } from '../../shared/stats'
import { sounds } from '../sound/sounds'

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
  const canSkip = !done && results.length + 1 < deck.length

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
      setGame(moved)
      sounds.tap()
    },
    [game, setGame],
  )

  const submit = useCallback(
    (value: string | null) => {
      if (completed) return next()
      const result = respond(game, value, directory)
      if (result === game) return
      setWrongAttempt(result.mistakes)
      setGame(result)
      if (result.mistakes) sounds.wrong()
      else if (result.phase === 'revealed') sounds.reveal()
      else sounds.correct(currentStreak(result.results), result.results.length === deck.length)

      const latest = result.results.at(-1)
      if (result.phase === 'typing' || !latest) return
      syncAnswer({
        placeId: latest.id,
        target: settings.target,
        level: settings.level,
        attempts: latest.attempts,
        revealed: latest.revealed,
        localDate: formatLocalDate(),
      })
    },
    [completed, deck.length, directory, game, next, setGame, settings, syncAnswer],
  )

  const openMap = useCallback(() => {
    setStudying(completed)
    setDialog('atlas')
    sounds.tap()
  }, [completed])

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

  // Consulter la carte suspend le passage automatique à la question suivante.
  useEffect(() => {
    if (phase !== 'correct' || dialog || studying) return
    const id = setTimeout(next, settings.level === 'hard' ? 1800 : 1200)
    return () => clearTimeout(id)
  }, [phase, next, dialog, settings.level, studying])

  function start(settings: Settings) {
    setDialog(null)
    setWrongAttempt(0)
    setStudying(false)
    setNavDirection(1)
    setGame(startGame(settings))
  }

  function change(patch: Partial<Settings>) {
    const proposed = { ...settings, ...patch }
    if (patch.level) {
      setGame({ ...game, settings: proposed })
      return
    }
    if (proposed.size === 20 && idsIn(proposed.region).length < 20) proposed.size = 'all'
    const started =
      results.length || game.mistakes || game.review || Object.keys(game.pending).length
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
    openMap,
    openShortcuts,
    study,
    resetError,
    start,
    change,
  }
}

export type QuizState = ReturnType<typeof useQuiz>
