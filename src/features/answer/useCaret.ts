import { useCallback, useRef, useState, type RefObject } from 'react'
import { useFinePointer } from '../../hooks/useFinePointer'

function overflows(input: HTMLInputElement) {
  return input.scrollWidth > input.clientWidth + 2 || input.scrollLeft > 0
}

// Suit le curseur natif pour placer le curseur animé au même endroit.
export function useCaret(inputRef: RefObject<HTMLInputElement | null>) {
  const ruler = useRef<HTMLSpanElement>(null)
  const finePointer = useFinePointer()
  const [index, setIndex] = useState(0)
  const [width, setWidth] = useState(0)
  const [focused, setFocused] = useState(false)
  const [selecting, setSelecting] = useState(false)
  const [composing, setComposing] = useState(false)
  const [overflowing, setOverflowing] = useState(false)

  const sync = useCallback(() => {
    const input = inputRef.current
    if (!input) return
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? start
    setIndex(end)
    setSelecting(start !== end)
    setOverflowing(overflows(input))
  }, [inputRef])

  const measure = useCallback(() => {
    if (ruler.current) setWidth(ruler.current.getBoundingClientRect().width)
    if (inputRef.current) setOverflowing(overflows(inputRef.current))
  }, [inputRef])

  return {
    ruler,
    index,
    setIndex,
    width,
    focused,
    setFocused,
    setSelecting,
    composing,
    setComposing,
    // Une sélection, un accent en cours ou un texte trop long gardent le rendu natif.
    plain: selecting || composing || overflowing,
    finePointer,
    sync,
    measure,
  }
}

export type Caret = ReturnType<typeof useCaret>
