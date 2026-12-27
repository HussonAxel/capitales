import type { ReactNode } from 'react'
import type { AppHotkeyId } from '@tanstack/react-hotkeys'
import { ArrowLeft, ArrowRight, Eye } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'
import { useHotkeyHint } from '../shortcuts/useHotkeyHint'
import type { HotkeyPulses } from '../shortcuts/useHotkeyPulses'
import type { QuizState } from './useQuiz'

interface ActionProps {
  id: AppHotkeyId
  className: string
  pulses: HotkeyPulses
  title?: string
  label?: string
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

function Action({ id, className, pulses, title, label, disabled, onClick, children }: ActionProps) {
  const { hint, keys } = useHotkeyHint(id)
  return (
    <button
      type="button"
      className={`${className} ${pulses.isPressed(id) ? 'hotkey-lit' : ''}`}
      aria-label={label}
      title={title && title + hint}
      aria-keyshortcuts={keys}
      disabled={disabled}
      onClick={() => {
        pulses.pulse(id)
        onClick()
      }}
    >
      {children}
    </button>
  )
}

export function QuestionActions({ quiz, pulses }: { quiz: QuizState; pulses: HotkeyPulses }) {
  const { t } = useLanguage()
  const { game, completed, canGoPrev, canSkip, next, go, submit } = quiz

  if (completed) {
    return (
      <Action id="question.next" className="reveal continue" pulses={pulses} onClick={next}>
        {game.results.length === game.deck.length ? t.question.results : t.question.next}{' '}
        <ArrowRight size={18} />
      </Action>
    )
  }

  return (
    <div className="question-actions">
      <Action
        id="question.prev"
        className="question-nav"
        pulses={pulses}
        label={t.question.previous}
        title={t.question.previousHint}
        disabled={!canGoPrev}
        onClick={() => go(-1)}
      >
        <ArrowLeft size={18} />
        <span>{t.question.back}</span>
      </Action>
      <Action
        id="question.reveal"
        className="reveal"
        pulses={pulses}
        title={t.revealAnswer}
        onClick={() => submit(null)}
      >
        <Eye size={18} /> {t.revealAnswer}
      </Action>
      <Action
        id="question.next"
        className="question-nav"
        pulses={pulses}
        label={t.question.skipLabel}
        title={t.question.skipHint}
        disabled={!canSkip}
        onClick={() => go(1)}
      >
        <span>{t.question.skip}</span>
        <ArrowRight size={18} />
      </Action>
    </div>
  )
}
