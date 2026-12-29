import { useCallback, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useTimer } from '../../hooks/useTimer'
import { sounds } from '../sound/sounds'
import { useLiquidScroll } from './useLiquidScroll'
import type { Suggestions } from './useSuggestions'

interface Params {
  suggestions: Suggestions
  line: number
  reducedMotion: boolean
  onBrowse: () => void
  placeId: string
}

// Le parcours de la liste au clavier et les fondus de ses bords.
export function useBrowsing({ suggestions, line, reducedMotion, placeId, onBrowse }: Params) {
  const { matches, setCursor, activeIndex, available, visible } = suggestions
  const list = useRef<HTMLDivElement>(null)
  const snappedTop = useRef<number | null>(null)
  const liquidScroll = useLiquidScroll(list, reducedMotion, visible)
  const [fadeTop, setFadeTop] = useState(false)
  const [fadeBottom, setFadeBottom] = useState(false)
  const [stretched, setStretched] = useState(false)
  const stretch = useTimer()

  const updateFade = useCallback(() => {
    const box = list.current
    // Les transformations de l’indicateur animé peuvent allonger scrollHeight.
    const last = box?.querySelector<HTMLElement>('.choice:last-child')
    setFadeTop(!!box && box.scrollTop > 2)
    setFadeBottom(
      !!box && !!last && box.scrollTop + box.clientHeight < last.offsetTop + last.offsetHeight - 2,
    )
  }, [])

  const stretchIndicator = useCallback(() => {
    if (reducedMotion) return
    setStretched(true)
    stretch.schedule(() => setStretched(false), 120)
  }, [reducedMotion, stretch])

  function bringToTop(index: number, scroll: (top: number) => void) {
    const row = list.current?.querySelector<HTMLElement>(`#choice-${index}`)
    scroll(row && index > 1 ? row.offsetTop - line : 0)
    // Sans animation, le navigateur peut signaler le saut avant que React
    // n’ait affiché la nouvelle sélection. Ce défilement vient de l’index.
    snappedTop.current = list.current?.scrollTop ?? null
  }

  // Après un changement de taille, garder la ligne active à l’écran, même
  // en fin de série quand la première réponse disponible est très loin.
  const reposition = useEffectEvent(() => {
    // Un défilement en cours, vers la lettre d’un indice, continue jusqu’au bout.
    bringToTop(activeIndex, liquidScroll.isRunning() ? liquidScroll.scrollTo : liquidScroll.snap)
    updateFade()
  })
  useLayoutEffect(() => {
    if (!list.current) return
    const resize = new ResizeObserver(reposition)
    resize.observe(list.current)
    reposition()
    return () => resize.disconnect()
  }, [matches, line, visible, placeId])

  function jump(index: number) {
    onBrowse()
    setCursor(index)
    stretchIndicator()
    bringToTop(index, liquidScroll.scrollTo)
    updateFade()
  }

  function onScroll() {
    updateFade()
    const box = list.current
    const jumped = box?.scrollTop === snappedTop.current
    snappedTop.current = null
    // Au doigt ou à la molette, garder la sélection dans la zone lisible.
    // Au clavier ou par l’index, le ressort connaît déjà la cible.
    if (!box || jumped || activeIndex < 0 || liquidScroll.isRunning()) return
    const top = box.scrollTop - (box.querySelector<HTMLElement>('.choice')?.offsetTop ?? 0)
    const first = Math.ceil(top / line)
    const last = Math.floor((top + box.clientHeight) / line) - 1
    if (activeIndex >= first && activeIndex <= last) return
    const middle = Math.round((first + last) / 2)
    const next =
      available.find((i) => i >= middle && i <= last) ??
      available.findLast((i) => i >= first && i < middle)
    if (next !== undefined) {
      onBrowse()
      setCursor(next)
    }
  }

  const browse = useCallback(
    (delta: 1 | -1) => {
      if (!available.length) return
      const current = available.indexOf(activeIndex)
      const start = current < 0 && delta < 0 ? 0 : current
      const next = available[(start + delta + available.length) % available.length]
      onBrowse()
      setCursor(next)
      sounds.select(delta)

      stretchIndicator()
      const row = list.current?.querySelector<HTMLElement>(`#choice-${next}`) ?? undefined
      liquidScroll.scrollRowIntoView(row, line)
    },
    [activeIndex, available, line, liquidScroll, onBrowse, setCursor, stretchIndicator],
  )

  const fade =
    fadeTop && fadeBottom ? 'fade-both' : fadeBottom ? 'fade-bottom' : fadeTop ? 'fade-top' : ''

  return { list, browse, jump, stretched, fade, onScroll }
}

export type Browsing = ReturnType<typeof useBrowsing>
