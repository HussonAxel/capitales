import { useLayoutEffect, useRef, type CSSProperties, type RefObject } from 'react'
import { CornerDownLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { Place } from '../../data/places'
import { normalize } from '../../game/answers'
import type { Game } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { HotkeyPulses } from '../shortcuts/useHotkeyPulses'
import { useShortcut } from '../shortcuts/useShortcut'
import { AnswerInput } from './AnswerInput'
import { MatchCount, MatchPosition, WrongAttempt } from './AnswerMeta'
import { Choices } from './Choices'
import { Commands } from './Commands'
import { DecryptedText } from './DecryptedText'
import { Feedback } from './Feedback'
import { useAlignment } from './useAlignment'
import { useAnswer } from './useAnswer'
import { useBrowsing } from './useBrowsing'

interface Props {
  place: Place
  game: Game
  alternative?: string
  inputRef: RefObject<HTMLInputElement | null>
  wrongAttempt: number
  streak: number
  dialogOpen: boolean
  canGoPrev: boolean
  canGoNext: boolean
  submit: (answer: string) => void
  resetError: () => void
  onType: () => void
  navigate: (direction: 1 | -1) => void
  openShortcuts: () => void
  pulses: HotkeyPulses
}

export function AnswerField({
  place,
  game,
  alternative,
  inputRef,
  wrongAttempt,
  streak,
  dialogOpen,
  canGoPrev,
  canGoNext,
  submit,
  resetError,
  onType,
  navigate,
  openShortcuts,
  pulses,
}: Props) {
  const { t } = useLanguage()
  const { phase, settings } = game
  const { level, target } = settings
  const completed = phase !== 'typing'
  const masked = level === 'hard'
  const reducedMotion = !!useReducedMotion()
  const board = useRef<HTMLDivElement>(null)

  const answer = useAnswer({
    place,
    game,
    reducedMotion,
    inputRef,
    submit,
    resetError,
    onType,
  })
  const { query, suggestions, caret } = answer
  const count = suggestions.matches.length
  const text = completed ? (alternative ?? place[target]) : query
  const layout = useAlignment(board, suggestions, text, masked)
  const { base, header, line, offset, band, inputScale, compact, height } = layout
  const fontSize = completed ? base * inputScale : Math.max(16, base * inputScale)
  const browsing = useBrowsing({
    suggestions,
    line,
    reducedMotion,
    placeId: place.id,
    onBrowse: onType,
  })

  const { setSelecting } = caret
  useLayoutEffect(() => {
    if (!wrongAttempt) return
    const input = inputRef.current
    // `select()` donnerait le focus au champ, donc ouvrirait le clavier du téléphone.
    if (input && document.activeElement === input) {
      input.setSelectionRange(0, input.value.length)
      setSelecting(true)
    }
    if (reducedMotion) return
    const shake = board.current?.animate(
      { transform: [0, -7, 6, -4, 3, 0].map((x) => `translateX(${x}px)`) },
      { duration: 310, easing: 'ease-out' },
    )
    return () => shake?.cancel()
  }, [wrongAttempt, inputRef, reducedMotion, setSelecting])

  const { pulse } = pulses
  const inField = (enabled: boolean) => ({
    enabled: enabled && !dialogOpen,
    pulse,
    target: inputRef,
  })
  useShortcut('answer.prev', () => browsing.browse(-1), inField(suggestions.canBrowse))
  useShortcut('answer.next', () => browsing.browse(1), inField(suggestions.canBrowse))
  useShortcut('answer.complete', answer.complete, inField(suggestions.canComplete))
  useShortcut('answer.clear', answer.clear, inField(!completed && !!query))
  useShortcut('answer.submit', answer.confirm, inField(true))

  return (
    <form
      className={`answers ${level === 'expert' ? 'solo' : ''}`}
      onSubmit={(event) => {
        event.preventDefault()
        pulse('answer.submit')
        answer.confirm()
      }}
    >
      <div
        className="lookup"
        ref={board}
        style={
          {
            fontSize: base,
            '--line': line + 'px',
            '--offset': offset + 'px',
            '--band': band + 'px',
          } as CSSProperties
        }
      >
        <motion.div
          className="beam"
          initial={false}
          animate={{
            x: offset,
            width: band,
            height: Math.min(header + base * 0.34 + count * line + 8, height),
          }}
          transition={
            reducedMotion
              ? { duration: 0 }
              : { type: 'spring', stiffness: 520, damping: 36, mass: 0.65 }
          }
        />
        <div
          className={`entry ${compact ? 'compact' : ''} ${caret.focused && !completed ? 'focused' : ''}`}
          style={{ height: header }}
        >
          <AnswerInput
            inputRef={inputRef}
            answer={answer}
            layout={layout}
            settings={settings}
            text={text}
            fontSize={fontSize}
            completed={completed}
            reducedMotion={reducedMotion}
          />
          {completed && masked && <DecryptedText key={text} text={text} fontSize={fontSize} />}
          {wrongAttempt ? (
            <WrongAttempt key={wrongAttempt} attempt={wrongAttempt} />
          ) : suggestions.visible && !masked ? (
            <MatchPosition
              current={suggestions.activeIndex + 1}
              count={count}
              target={target}
              blocked={suggestions.blocked}
            />
          ) : suggestions.visible ? (
            <MatchCount count={count} target={target} reducedMotion={reducedMotion} />
          ) : null}
          {/* Absent après la réponse : un double appui ne doit pas passer la question. */}
          {!completed && (
            <button
              type="submit"
              className="submit-icon"
              disabled={suggestions.blocked}
              aria-label={t.answer.submitLabel}
              // Le champ garde le focus, et le clavier du téléphone reste comme il est.
              onMouseDown={(event) => event.preventDefault()}
            >
              <CornerDownLeft size={23} />
            </button>
          )}
        </div>

        {masked && !normalize(query) && !completed && (
          <p className="masked-help">{t.answer.maskedHelp}</p>
        )}
        {suggestions.visible && (
          <Choices
            answer={answer}
            browsing={browsing}
            layout={layout}
            masked={masked}
            target={target}
            inputRef={inputRef}
            reducedMotion={reducedMotion}
          />
        )}
        {completed && <Feedback correct={phase === 'correct'} streak={streak} note={place.note} />}
      </div>
      <Commands
        answer={answer}
        completed={completed}
        canGoPrev={canGoPrev}
        canGoNext={canGoNext}
        navigate={navigate}
        openShortcuts={openShortcuts}
        pulses={pulses}
      />
    </form>
  )
}
