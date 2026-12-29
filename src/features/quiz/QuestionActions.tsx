import type { ReactNode } from 'react'
import type { AppHotkeyId } from '@tanstack/react-hotkeys'
import { ArrowLeft, ArrowRight, Eye, Lightbulb } from 'lucide-react'
import { canHint, isLastStep } from '../../game/quiz'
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
  const { game, completed, canGoPrev, canSkip, next, go, assist } = quiz
  const last = completed && isLastStep(game)
  const hinting = canHint(game)
  const help = hinting ? t.hints.ask : t.revealAnswer

  // « Suivant » prend la place de « Passer », jamais celle de « Voir la réponse » :
  // appuyer plusieurs fois au même endroit révélerait les questions à la chaîne.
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
        title={help}
        disabled={completed}
        onClick={assist}
      >
        {hinting ? <Lightbulb size={18} /> : <Eye size={18} />} {help}
      </Action>
      <Action
        id="question.next"
        className={`question-nav ${completed ? 'continue' : ''}`}
        pulses={pulses}
        label={completed ? undefined : t.question.skipLabel}
        title={completed ? undefined : t.question.skipHint}
        disabled={!completed && !canSkip}
        onClick={completed ? next : () => go(1)}
      >
        <span>{!completed ? t.question.skip : last ? t.question.results : t.question.next}</span>
        <ArrowRight size={18} />
      </Action>
    </div>
  )
}
