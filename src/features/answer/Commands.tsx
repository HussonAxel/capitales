import { useAppHotkeys } from '@tanstack/react-hotkeys'
import { Keyboard } from 'lucide-react'
import { HotkeyKeycaps } from '../../components/Keycap'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { HotkeyPulses } from '../shortcuts/useHotkeyPulses'
import { CommandButton } from './CommandButton'
import type { Answer } from './useAnswer'

interface Props {
  answer: Answer
  completed: boolean
  canGoPrev: boolean
  canGoNext: boolean
  navigate: (direction: 1 | -1) => void
  openShortcuts: () => void
  pulses: HotkeyPulses
}

// Le rappel des touches utiles, sous la réponse.
export function Commands({
  answer,
  completed,
  canGoPrev,
  canGoNext,
  navigate,
  openShortcuts,
  pulses,
}: Props) {
  const { t } = useLanguage()
  const hotkeys = useAppHotkeys()
  const { canBrowse, canComplete } = answer.suggestions
  const previous = pulses.isPressed('answer.prev')
  const next = pulses.isPressed('answer.next')

  return (
    <div className="commands" aria-label={t.answer.activeShortcuts}>
      {canBrowse && (
        <>
          <span className={`command-item ${previous || next ? 'lit' : ''}`}>
            <HotkeyKeycaps binding={hotkeys['answer.prev'].hotkey} pressed={previous} />
            <HotkeyKeycaps binding={hotkeys['answer.next'].hotkey} pressed={next} />
            <span>{t.answer.choose}</span>
          </span>
          <CommandButton
            id="answer.complete"
            label={t.answer.complete}
            run={answer.complete}
            disabled={!canComplete}
            pulses={pulses}
          />
        </>
      )}
      <CommandButton
        id="answer.submit"
        label={completed ? t.answer.continue : t.answer.submit}
        disabled={answer.suggestions.blocked}
        pulses={pulses}
      />
      {!completed && (
        <>
          <CommandButton
            id="question.prev"
            label={t.question.back}
            run={() => navigate(-1)}
            disabled={!canGoPrev}
            pulses={pulses}
          />
          <CommandButton
            id="question.next"
            label={t.question.skip}
            run={() => navigate(1)}
            disabled={!canGoNext}
            pulses={pulses}
          />
        </>
      )}
      <CommandButton
        id="shortcuts.open"
        label={t.answer.shortcuts}
        run={openShortcuts}
        className="command-shortcuts"
        fallback={<Keyboard size={15} aria-hidden="true" />}
        pulses={pulses}
      />
    </div>
  )
}
