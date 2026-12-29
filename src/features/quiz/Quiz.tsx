import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate } from '@tanstack/react-router'
import { accountsEnabled } from '../../app/features'
import { useSession } from '../../app/session'
import { Toast, type ToastAction, type ToastTone } from '../../components/Toast'
import { promptFor } from '../../game/answers'
import { currentPlace, currentStreak } from '../../game/quiz'
import { copyShareUrl, formatSettingsSearch } from '../../game/share'
import { useLanguage } from '../../i18n/LanguageProvider'
import { formatLocalDate } from '../../shared/stats'
import { PENDING_IMPORT_KEY } from '../account/AccountForm'
import { AnswerField } from '../answer/AnswerField'
import { useHotkeyPulses } from '../shortcuts/useHotkeyPulses'
import { Header } from './Header'
import { Progress } from './Progress'
import { Question } from './Question'
import { QuestionActions } from './QuestionActions'
import { QuizDialogs } from './QuizDialogs'
import { useHintMap } from './useHintMap'
import { useQuiz } from './useQuiz'
import { useQuizHotkeys } from './useQuizHotkeys'

type VerificationStatus = 'ok' | 'error' | null

function readVerificationStatus(): VerificationStatus {
  if (!accountsEnabled || typeof window === 'undefined') return null
  const params = new URLSearchParams(window.location.search)
  if (!params.has('verified')) return null
  return params.get('error') ? 'error' : 'ok'
}

interface QuizToast {
  tone: ToastTone
  message: string
  action?: ToastAction
}

export function Quiz() {
  const { t, language, directory } = useLanguage()
  const { persistent, user, authReady, syncBatch } = useSession()
  const [verifyStatus, setVerifyStatus] = useState<VerificationStatus>(readVerificationStatus)
  const [toast, setToast] = useState<QuizToast | null>(null)
  const importedAfterVerify = useRef(false)
  const quiz = useQuiz()
  const pulses = useHotkeyPulses()
  const inputRef = useRef<HTMLInputElement>(null)
  useQuizHotkeys(quiz, pulses)

  const { game, dialog, setDialog, done, completed, wrongAttempt, change } = quiz
  const { settings, deck, phase, results, review } = game
  const hintMap = useHintMap(game, wrongAttempt > 0)

  // Synchronise la barre d’adresse avec la configuration courante pour le partage par URL.
  useEffect(() => {
    if (done || window.location.pathname !== '/') return
    const nextSearch = review ? '' : formatSettingsSearch(settings)
    if (window.location.search !== nextSearch) {
      window.history.replaceState({}, '', `/${nextSearch}`)
    }
  }, [done, review, settings])

  useEffect(() => {
    if (verifyStatus !== 'ok' || !authReady || !user || importedAfterVerify.current) return
    let pending = false
    try {
      pending = sessionStorage.getItem(PENDING_IMPORT_KEY) === '1'
      if (pending) sessionStorage.removeItem(PENDING_IMPORT_KEY)
    } catch {
      pending = false
    }
    if (!pending || results.length === 0) return
    importedAfterVerify.current = true
    const localDate = formatLocalDate()
    void syncBatch(
      results.map(({ id, attempts, revealed }) => ({
        placeId: id,
        target: settings.target,
        level: settings.level,
        attempts,
        revealed,
        localDate,
      })),
    )
  }, [verifyStatus, authReady, user, results, settings.target, settings.level, syncBatch])

  const shareConfig = useCallback(async () => {
    const copied = await copyShareUrl(settings)
    setVerifyStatus(null)
    setToast({
      tone: copied ? 'success' : 'error',
      message: copied ? t.share.copied : t.share.failed,
    })
  }, [settings, t.share.copied, t.share.failed])

  const activeToast: QuizToast | null = verifyStatus
    ? {
        tone: verifyStatus === 'error' ? 'error' : 'success',
        message: verifyStatus === 'error' ? t.account.verifyErrorBanner : t.account.verifiedBanner,
        action:
          verifyStatus === 'error'
            ? {
                label: t.account.verifyOpenAccount,
                onClick: () => {
                  setVerifyStatus(null)
                  setToast(null)
                  setDialog('account')
                },
              }
            : undefined,
      }
    : toast

  const focusField = useCallback(() => {
    if (window.matchMedia('(pointer: fine)').matches)
      inputRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (!dialog && !done) focusField()
  }, [dialog, phase, deck, game.index, game.help, settings, language, done, focusField])

  if (done) return <Navigate to="/bilan" replace />

  const place = currentPlace(game, directory)
  const prompt = promptFor(settings.target, place)
  const alternative = completed ? results.find(({ id }) => id === place.id)?.alternative : undefined
  const located = completed || settings.level !== 'expert'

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
          <Question
            place={place}
            prompt={prompt}
            alternative={alternative}
            target={settings.target}
            located={located}
            completed={completed}
            celebrate={phase === 'correct'}
            direction={quiz.navDirection}
            recalling={!!game.recalling}
            hintMap={hintMap}
            openMap={quiz.openMap}
            study={quiz.study}
          >
            <QuestionActions quiz={quiz} pulses={pulses} />
          </Question>
          <AnswerField
            game={game}
            inputRef={inputRef}
            place={place}
            alternative={alternative}
            dialogOpen={dialog !== null}
            canGoPrev={quiz.canGoPrev}
            canGoNext={quiz.canSkip}
            submit={quiz.submit}
            wrongAttempt={wrongAttempt}
            streak={currentStreak(results)}
            resetError={quiz.resetError}
            onType={quiz.startRun}
            navigate={quiz.go}
            openShortcuts={quiz.openShortcuts}
            pulses={pulses}
          />
          <div className="sr-only" aria-live="assertive">
            {wrongAttempt
              ? t.question.wrong(wrongAttempt)
              : completed
                ? `${phase === 'correct' ? t.correctAnswer : t.answerRevealed}. ${prompt}, ${alternative ?? place[settings.target]}`
                : ''}
          </div>
        </main>
        <Progress
          game={game}
          resize={(size) => change({ size })}
          restart={() => change({})}
          share={() => void shareConfig()}
        />
      </div>
      <QuizDialogs quiz={quiz} place={located ? place : undefined} alternative={alternative} />
      <Toast
        open={activeToast !== null}
        tone={activeToast?.tone ?? 'success'}
        message={activeToast?.message ?? ''}
        action={activeToast?.action}
        onClose={() => {
          setVerifyStatus(null)
          setToast(null)
        }}
      />
    </div>
  )
}
