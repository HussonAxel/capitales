import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate } from '@tanstack/react-router'
import {
  useAppHotkeys,
  useFormatForAria,
  useFormatForDisplay,
  useHotkey,
  type DisplayHotkey,
} from '@tanstack/react-hotkeys'
import { ArrowLeft, ArrowRight, Check, Eye, Earth, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { idsIn } from '../data/places'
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
import { useLanguage } from '../language'
import { useSession } from '../session'
import { Header, Help, Modal, Progress } from './Controls'
import { Globe } from './Globe'
import { Atlas } from './Atlas'
import { cityFor } from '../data/coordinates'
import { AnswerField } from './AnswerField'
import { AccountDialog } from './AccountDialog'
import { ShortcutsDialog } from './ShortcutsDialog'
import { useHotkeyPulses } from './Keycap'
import { formatLocalDate } from '../shared/stats'

export function Quiz() {
  const { t, language, directory } = useLanguage()
  const { game, setGame, persistent, syncAnswer } = useSession()
  const { settings, deck, phase, results } = game
  const [dialog, setDialog] = useState<
    Settings | 'help' | 'atlas' | 'shortcuts' | 'account' | null
  >(null)
  const [studying, setStudying] = useState(false)
  const [wrongAttempt, setWrongAttempt] = useState(0)
  const [navDirection, setNavDirection] = useState<1 | -1>(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const reducedMotion = !!useReducedMotion()
  const hotkeys = useAppHotkeys()
  const formatForDisplay = useFormatForDisplay()
  const formatForAria = useFormatForAria()
  const pulses = useHotkeyPulses()

  const done = isFinished(game)
  const completed = phase !== 'typing'
  const previous = done ? game : navigate(game, -1)
  const canGoPrev = !done && !completed && previous !== game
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

  const onSubmit = useCallback(
    (value: string | null) => {
      if (completed) return next()
      const result = respond(game, value, directory)
      if (result === game) return
      setWrongAttempt(result.mistakes)
      setGame(result)
      if (result.mistakes) sounds.wrong()
      else if (result.phase === 'revealed') sounds.reveal()
      else sounds.correct(currentStreak(result.results), result.results.length === deck.length)
      if (result.phase !== 'typing') {
        const latest = result.results.at(-1)
        if (latest) {
          syncAnswer({
            placeId: latest.id,
            target: settings.target,
            level: settings.level,
            attempts: latest.attempts,
            revealed: latest.revealed,
            localDate: formatLocalDate(),
          })
        }
      }
    },
    [
      completed,
      deck.length,
      directory,
      game,
      next,
      setGame,
      settings.level,
      settings.target,
      syncAnswer,
    ],
  )

  const openMap = useCallback(() => {
    setStudying(completed)
    setDialog('atlas')
    sounds.tap()
  }, [completed])

  const resetError = useCallback(() => setWrongAttempt(0), [])

  useHotkey(
    hotkeys['question.prev'],
    () => {
      pulses.pulse('question.prev')
      go(-1)
    },
    { enabled: !dialog && canGoPrev },
  )

  useHotkey(
    hotkeys['question.next'],
    () => {
      pulses.pulse('question.next')
      if (completed) next()
      else go(1)
    },
    { enabled: !dialog && !done && (completed || canSkip) },
  )

  useHotkey(
    hotkeys['question.reveal'],
    () => {
      pulses.pulse('question.reveal')
      onSubmit(null)
    },
    { enabled: !dialog && !done && !completed },
  )

  useHotkey(
    hotkeys['atlas.toggle'],
    () => {
      pulses.pulse('atlas.toggle')
      openMap()
    },
    { enabled: !dialog && !done },
  )

  useHotkey(
    hotkeys['sound.toggle'],
    () => {
      pulses.pulse('sound.toggle')
      sounds.toggle()
    },
    { enabled: !dialog && !done },
  )

  useHotkey(
    hotkeys['shortcuts.open'],
    () => {
      pulses.pulse('shortcuts.open')
      setDialog('shortcuts')
      sounds.tap()
    },
    { enabled: !dialog && !done },
  )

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
  }, [dialog, phase, deck, game.index, settings, language, done, focusField])

  if (done) return <Navigate to="/bilan" replace />

  const place = currentPlace(game, directory)
  const prompt = promptFor(settings.target, place)
  const alternative = completed ? results.at(-1)?.alternative : undefined

  const located = completed || settings.level !== 'expert'
  const city = cityFor(place, language, alternative)

  const hintFor = (binding: (typeof hotkeys)['question.prev']['hotkey']) =>
    binding ? ` (${formatForDisplay(binding as DisplayHotkey)})` : ''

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
    if (game.results.length || game.mistakes || game.review || Object.keys(game.pending).length)
      setDialog(proposed)
    else start(proposed)
  }

  return (
    <div className="game" data-phase={wrongAttempt ? 'wrong' : phase}>
      {wrongAttempt > 0 && <div key={wrongAttempt} className="miss-pulse" aria-hidden="true" />}
      <div className="shell">
        <Header
          settings={settings}
          change={change}
          help={() => setDialog('help')}
          shortcuts={() => setDialog('shortcuts')}
          account={() => setDialog('account')}
        />
        {!persistent && (
          <p className="warning" role="status">
            {t.question.notSaved}
          </p>
        )}
        <main className="stage">
          <section className="question" aria-label={t.question.label}>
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
                  ? (t.question.specialPrompts[place.id] ?? t.question.findCapital)
                  : t.question.findCountry}
                <button
                  className="compact-map"
                  type="button"
                  aria-label={t.enlargeMap}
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
                initial={
                  reducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: navDirection * 18, y: 4, filter: 'blur(4px)' }
                }
                animate={{ opacity: 1, x: 0, y: 0, filter: 'blur(0px)' }}
                transition={
                  reducedMotion
                    ? { duration: 0.1 }
                    : { type: 'spring', stiffness: 360, damping: 30, mass: 0.8 }
                }
              >
                {prompt}
              </motion.h1>
            </div>
            {completed ? (
              <button
                type="button"
                className={`reveal continue ${pulses.isPressed('question.next') ? 'hotkey-lit' : ''}`}
                aria-keyshortcuts={formatForAria(hotkeys['question.next'].hotkey)}
                onClick={next}
              >
                {results.length === deck.length ? t.question.results : t.question.next}{' '}
                <ArrowRight size={18} />
              </button>
            ) : (
              <div className="question-actions">
                <button
                  type="button"
                  className={`question-nav ${pulses.isPressed('question.prev') ? 'hotkey-lit' : ''}`}
                  aria-label={t.question.previous}
                  title={t.question.previousHint + hintFor(hotkeys['question.prev'].hotkey)}
                  aria-keyshortcuts={formatForAria(hotkeys['question.prev'].hotkey)}
                  disabled={!canGoPrev}
                  onClick={() => {
                    pulses.pulse('question.prev')
                    go(-1)
                  }}
                >
                  <ArrowLeft size={18} />
                  <span>{t.question.back}</span>
                </button>
                <button
                  type="button"
                  className={`reveal ${pulses.isPressed('question.reveal') ? 'hotkey-lit' : ''}`}
                  title={t.revealAnswer + hintFor(hotkeys['question.reveal'].hotkey)}
                  aria-keyshortcuts={formatForAria(hotkeys['question.reveal'].hotkey)}
                  onClick={() => {
                    pulses.pulse('question.reveal')
                    onSubmit(null)
                  }}
                >
                  <Eye size={18} /> {t.revealAnswer}
                </button>
                <button
                  type="button"
                  className={`question-nav ${pulses.isPressed('question.next') ? 'hotkey-lit' : ''}`}
                  aria-label={t.question.skipLabel}
                  title={t.question.skipHint + hintFor(hotkeys['question.next'].hotkey)}
                  aria-keyshortcuts={formatForAria(hotkeys['question.next'].hotkey)}
                  disabled={!canSkip}
                  onClick={() => {
                    pulses.pulse('question.next')
                    go(1)
                  }}
                >
                  <span>{t.question.skip}</span>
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
            dialogOpen={dialog !== null}
            canGoPrev={canGoPrev}
            canGoNext={canSkip}
            submit={onSubmit}
            wrongAttempt={wrongAttempt}
            streak={currentStreak(results)}
            resetError={resetError}
            onNavigateQuestion={go}
            onOpenShortcuts={() => {
              setDialog('shortcuts')
              sounds.tap()
            }}
            pulseHotkey={pulses.pulse}
            isHotkeyPressed={pulses.isPressed}
          />
          <div className="sr-only" aria-live="assertive">
            {wrongAttempt
              ? t.question.wrong(wrongAttempt)
              : completed
                ? `${phase === 'correct' ? t.correctAnswer : t.answerRevealed}. ${prompt}, ${alternative ?? place[settings.target]}`
                : ''}
          </div>
        </main>
        <Progress game={game} resize={(size) => change({ size })} restart={() => change({})} />
      </div>
      {dialog === 'help' && (
        <Help close={() => setDialog(null)} openShortcuts={() => setDialog('shortcuts')} />
      )}
      {dialog === 'shortcuts' && <ShortcutsDialog close={() => setDialog(null)} />}
      {dialog === 'account' && <AccountDialog close={() => setDialog(null)} />}
      {dialog === 'atlas' && (
        <Atlas
          place={located ? place : undefined}
          alternative={alternative}
          hidden={completed ? undefined : settings.target}
          close={() => setDialog(null)}
        />
      )}
      {dialog && typeof dialog === 'object' && (
        <Modal title={t.question.replace} close={() => setDialog(null)}>
          <p>{t.question.replaceWarning(results.length, deck.length)}</p>
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                sounds.tap()
                setDialog(null)
              }}
            >
              <X size={18} /> {t.cancel}
            </button>
            <button
              type="button"
              className="primary"
              onClick={() => {
                sounds.tap()
                start(dialog)
              }}
            >
              <Check size={18} /> {t.question.start}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
