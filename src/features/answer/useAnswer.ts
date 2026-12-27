import { useCallback, useLayoutEffect, useMemo, useState, type RefObject } from 'react'
import type { Place } from '../../data/places'
import { matchText, normalize } from '../../game/answers'
import type { Settings } from '../../game/quiz'
import { sounds } from '../sound/sounds'
import { useCaret } from './useCaret'
import { useSuggestions } from './useSuggestions'
import { useTypingEffects, type EditOptions } from './useTypingEffects'

interface Params {
  place: Place
  deck: string[]
  settings: Settings
  completed: boolean
  reducedMotion: boolean
  inputRef: RefObject<HTMLInputElement | null>
  submit: (answer: string) => void
  resetError: () => void
  onType: () => void
}

// La saisie en cours et tout ce qui la modifie.
export function useAnswer({
  place,
  deck,
  settings,
  completed,
  reducedMotion,
  inputRef,
  submit,
  resetError,
  onType,
}: Params) {
  // Les brouillons restent en mémoire uniquement pendant la série.
  const drafts = useMemo(() => new Map<string, string>(), [deck, settings.level])
  const [query, setQuery] = useState('')
  const suggestions = useSuggestions(settings, query, completed)
  const typing = useTypingEffects(reducedMotion)
  const caret = useCaret(inputRef)
  const { setCursor, canComplete, completion, current } = suggestions
  const { setIndex, setSelecting } = caret

  useLayoutEffect(() => {
    if (completed) drafts.delete(place.id)
    const draft = drafts.get(place.id) ?? ''
    setQuery(draft)
    setIndex(draft.length)
    typing.reset(draft.length)
    setCursor(null)
    resetError()
  }, [place, drafts, completed, resetError, setCursor, setIndex, typing.reset])

  const edit = useCallback(
    (value: string, options?: EditOptions) => {
      drafts.set(place.id, value)
      setQuery(value)
      setCursor(null)
      resetError()
      onType()
      typing.play(query, value, options)

      const end = options ? value.length : (inputRef.current?.selectionEnd ?? value.length)
      setIndex(Math.min(end, value.length))
      setSelecting(false)
    },
    [
      drafts,
      inputRef,
      place.id,
      onType,
      query,
      resetError,
      setCursor,
      setIndex,
      setSelecting,
      typing.play,
    ],
  )

  const complete = useCallback(() => {
    if (!canComplete || !completion) return
    edit(matchText(completion), { cascade: true })
    sounds.select()
  }, [canComplete, completion, edit])

  const clear = useCallback(() => {
    if (!completed && query) edit('', { evaporate: true })
  }, [completed, edit, query])

  const confirm = useCallback(
    (answer?: string) => {
      const value = answer ?? (current ? matchText(current) : query)
      if (!completed && !normalize(value)) {
        inputRef.current?.focus()
        return
      }
      submit(value)
      inputRef.current?.focus({ preventScroll: true })
    },
    [completed, current, inputRef, query, submit],
  )

  return { query, suggestions, typing, caret, edit, complete, clear, confirm }
}

export type Answer = ReturnType<typeof useAnswer>
