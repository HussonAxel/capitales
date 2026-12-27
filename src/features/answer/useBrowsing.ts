import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useTimer } from '../../hooks/useTimer'
import { sounds } from '../sound/sounds'
import { useLiquidScroll } from './useLiquidScroll'
import type { Suggestions } from './useSuggestions'

interface Params {
  suggestions: Suggestions
  line: number
  reducedMotion: boolean
  // La liste remonte en haut dès que la saisie ou la question change.
  query: string
  placeId: string
}

// Le parcours de la liste au clavier et les fondus de ses bords.
export function useBrowsing({ suggestions, line, reducedMotion, query, placeId }: Params) {
  const { matches, setCursor, activeIndex, canBrowse, visible } = suggestions
  const count = matches.length
  const list = useRef<HTMLDivElement>(null)
  const liquidScroll = useLiquidScroll(list, reducedMotion, visible)
  const [fadeTop, setFadeTop] = useState(false)
  const [fadeBottom, setFadeBottom] = useState(false)
  const [stretched, setStretched] = useState(false)
  const stretch = useTimer()

  const updateFade = useCallback(() => {
    const box = list.current
    setFadeTop(!!box && box.scrollTop > 2)
    setFadeBottom(!!box && box.scrollTop + box.clientHeight < box.scrollHeight - 2)
  }, [])

  useLayoutEffect(() => {
    if (!list.current) return
    const resize = new ResizeObserver(updateFade)
    resize.observe(list.current)
    liquidScroll.snap(0)
    updateFade()
    return () => resize.disconnect()
  }, [query, count, line, visible, placeId, liquidScroll, updateFade])

  const browse = useCallback(
    (delta: 1 | -1) => {
      if (!canBrowse) return
      const next =
        activeIndex < 0 ? (delta > 0 ? 0 : count - 1) : (activeIndex + delta + count) % count
      setCursor(next)
      sounds.select(delta)

      if (!reducedMotion) {
        setStretched(true)
        stretch.schedule(() => setStretched(false), 120)
      }
      const row = list.current?.querySelector<HTMLElement>(`#choice-${next}`) ?? undefined
      liquidScroll.scrollRowIntoView(row, line)
    },
    [activeIndex, canBrowse, count, line, liquidScroll, reducedMotion, setCursor, stretch],
  )

  const fade =
    fadeTop && fadeBottom ? 'fade-both' : fadeBottom ? 'fade-bottom' : fadeTop ? 'fade-top' : ''

  return { list, browse, stretched, fade, updateFade }
}

export type Browsing = ReturnType<typeof useBrowsing>
