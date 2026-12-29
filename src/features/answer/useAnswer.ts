import { useCallback, useLayoutEffect, useMemo, useState, type RefObject } from 'react'
import type { Place } from '../../data/places'
import { matchText, normalize } from '../../game/answers'
import type { Game } from '../../game/quiz'
import { sounds } from '../sound/sounds'
import { useCaret } from './useCaret'
import { useSuggestions } from './useSuggestions'
import { useTypingEffects, type EditOptions } from './useTypingEffects'

interface Params {
  place: Place
  game: Game
  reducedMotion: boolean
  inputRef: RefObject<HTMLInputElement | null>
  submit: (answer: string) => void
  resetError: () => void
  onType: () => void
}

// La saisie en cours et tout ce qui la modifie.
export function useAnswer({
  place,
  game,
  reducedMotion,
  inputRef,
  submit,
  resetError,
  onType,
}: Params) {
  const { deck, settings } = game
  const completed = game.phase !== 'typing'
  // Les brouillons restent en mémoire uniquement pendant la série.
  const drafts = useMemo(() => new Map<string, string>(), [deck, settings.level])
  const [query, setQuery] = useState('')
  const suggestions = useSuggestions(game, query)
  const typing = useTypingEffects(reducedMotion)
  const caret = useCaret(inputRef)
  const { setCursor, canComplete, completion, current, blocked } = suggestions
  const { setIndex, setSelecting, finePointer } = caret

  const show = useCallback(
    (draft: string) => {
      setQuery(draft)
      setIndex(draft.length)
      typing.reset(draft.length)
    },
    [setIndex, typing.reset],
  )

  useLayoutEffect(() => {
    if (completed) drafts.delete(place.id)
    show(drafts.get(place.id) ?? '')
    setCursor(null)
    resetError()
  }, [place, drafts, completed, resetError, setCursor, show])

  // Après une erreur en mode guidé : la réponse est écartée, la liste revient entière.
  const wipe = useCallback(() => {
    if (!query) return
    drafts.delete(place.id)
    show('')
    setCursor(null)
  }, [drafts, place.id, query, setCursor, show])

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

  const choose = useCallback(
    (value: string) => {
      submit(value)
      // Sur mobile, donner le focus au champ ouvre le clavier, même s’il l’a déjà.
      if (finePointer) inputRef.current?.focus({ preventScroll: true })
    },
    [finePointer, inputRef, submit],
  )

  const confirm = useCallback(() => {
    const value = current ? matchText(current) : query
    if (!completed && (blocked || !normalize(value))) {
      inputRef.current?.focus()
      return
    }
    choose(value)
  }, [blocked, choose, completed, current, inputRef, query])

  return { query, suggestions, typing, caret, edit, complete, clear, wipe, choose, confirm }
}

export type Answer = ReturnType<typeof useAnswer>
