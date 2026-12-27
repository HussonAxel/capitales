import { useLayoutEffect, type RefObject } from 'react'
import type { Settings } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'
import { InputEffects } from './InputEffects'
import type { Alignment } from './useAlignment'
import type { Answer } from './useAnswer'

interface Props {
  inputRef: RefObject<HTMLInputElement | null>
  answer: Answer
  layout: Alignment
  settings: Settings
  text: string
  fontSize: number
  completed: boolean
  reducedMotion: boolean
}

export function AnswerInput({
  inputRef,
  answer,
  layout,
  settings,
  text,
  fontSize,
  completed,
  reducedMotion,
}: Props) {
  const { t } = useLanguage()
  const { query, edit, suggestions, typing, caret } = answer
  const { gap, offset, band } = layout
  const { measure } = caret

  useLayoutEffect(measure, [measure, query, caret.index, fontSize, gap, offset, band])

  const animated = !reducedMotion && !completed
  const mirrored = animated && !caret.plain && typing.settledLength < query.length
  const liquidCaret = animated && !caret.plain && caret.finePointer && caret.focused
  const combobox = settings.level === 'easy' && !completed
  const className = [
    completed && settings.level === 'hard' ? 'decoding' : band ? 'highlighted' : '',
    mirrored ? 'mirrored' : '',
    liquidCaret ? 'custom-caret' : '',
    animated ? 'has-animated-placeholder' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <input
        ref={inputRef}
        value={text}
        placeholder={t.answer.placeholder}
        aria-label={settings.target === 'country' ? t.countryToFind : t.capitalToFind}
        aria-describedby="question"
        role={combobox ? 'combobox' : undefined}
        aria-autocomplete={combobox ? 'list' : undefined}
        aria-expanded={combobox ? suggestions.matches.length > 0 : undefined}
        aria-controls={combobox ? 'answers' : undefined}
        aria-activedescendant={
          suggestions.current ? `choice-${suggestions.activeIndex}` : undefined
        }
        autoComplete="off"
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="none"
        inputMode="text"
        maxLength={70}
        enterKeyHint={completed ? 'next' : 'done'}
        readOnly={completed}
        className={className}
        style={{ paddingLeft: gap, fontSize }}
        onFocus={() => {
          caret.setFocused(true)
          caret.sync()
        }}
        onBlur={() => caret.setFocused(false)}
        onSelect={caret.sync}
        onClick={caret.sync}
        onKeyUp={caret.sync}
        onCompositionStart={() => caret.setComposing(true)}
        onCompositionEnd={(event) => {
          caret.setComposing(false)
          edit(event.currentTarget.value)
        }}
        onChange={(event) => edit(event.target.value)}
        onKeyDown={(event) => {
          if (event.repeat && event.key === 'Enter') event.preventDefault()
        }}
      />
      {/* Règle invisible : sa largeur donne la position du curseur animé. */}
      <span ref={caret.ruler} className="caret-ruler" aria-hidden="true" style={{ fontSize }}>
        {query.slice(0, caret.index)}
      </span>
      {animated && (
        <InputEffects
          answer={answer}
          layout={layout}
          fontSize={fontSize}
          mirrored={mirrored}
          liquidCaret={liquidCaret}
        />
      )}
    </>
  )
}
