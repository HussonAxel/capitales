import { useLayoutEffect, useMemo, useState, type RefObject } from 'react'
import type { Match } from '../../game/answers'

const measuring = document.createElement('canvas').getContext('2d')!

function measure(value: string) {
  return measuring.measureText(value).width
}

// Le repère commun se déplace vers la droite pour faire de la place aux
// préfixes. Les noms les plus longs se réduisent indépendamment du reste.
export function useAlignment(
  board: RefObject<HTMLDivElement | null>,
  matches: Match[],
  text: string,
  masked: boolean,
) {
  const [dimensions, setDimensions] = useState({ width: 600, height: 600 })
  useLayoutEffect(() => {
    const node = board.current!
    function update() {
      setDimensions({ width: node.clientWidth, height: node.clientHeight })
    }
    const observer = new ResizeObserver(update)
    observer.observe(node)
    document.fonts.addEventListener('loadingdone', update)
    update()
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', update)
    }
  }, [board])

  return useMemo(() => {
    const { width, height } = dimensions
    const base = Math.round(Math.max(28, Math.min(62, width / 11.85, height / 10.1)))
    measuring.font = `630 ${base}px "DM Sans Variable", sans-serif`
    measuring.letterSpacing = `${base * -0.055}px`
    const gap = Math.round(base * 0.13)
    const reserved = width < 510 ? 48 : 56
    const room = Math.max(100, width - reserved)
    const partWidth = (part: string) => (masked ? part.length * base * 0.57 : measure(part))
    const widths = matches.map(({ before, hit, after }) => ({
      before: partWidth(before),
      hit: measure(hit),
      after: partWidth(after),
    }))
    const longestHit = Math.max(measure(text), ...widths.map((w) => w.hit))
    const longestBefore = Math.max(0, ...widths.map((w) => w.before))
    const prefixRoom = Math.max(room * 0.2, room - longestHit - 2 * gap)
    const offset = Math.ceil(
      Math.min(longestBefore + (longestBefore ? 2 : 0), room * 0.41, prefixRoom),
    )
    const suffixRoom = widths.some((w) => w.after) ? room * 0.22 : 0
    const band =
      text && matches.length
        ? Math.min(Math.ceil(longestHit + 2 * gap), room - offset - suffixRoom)
        : 0
    const available = room - offset - band
    const scale = (limit: number, length: number) =>
      length ? Math.min(1, limit / (length + 1)) : 1
    const sizes = widths.map((w) => ({
      before: scale(offset, w.before),
      hit: scale(band - 2 * gap, w.hit),
      after: scale(available, w.after),
    }))
    return {
      base,
      offset,
      band,
      sizes,
      height,
      compact: width - offset - Math.max(band, measure(text)) < 185,
      gap: band ? gap : 0,
      inputScale: scale((band || room) - 2 * gap, measure(text)),
      line: Math.round(base * 1.275),
      header: Math.round(base * 1.95),
    }
  }, [dimensions, matches, masked, text])
}

export type Alignment = ReturnType<typeof useAlignment>
