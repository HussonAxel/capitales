import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Garde un état impulsionnel (~185 ms) par action déclenchée afin que même une
 * frappe très brève déclenche une animation tactile lisible sur le keycap.
 */
export function useHotkeyPulses(durationMs = 185) {
  const [active, setActive] = useState<Record<string, number>>({})
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const pulse = useCallback(
    (id: string) => {
      const existing = timers.current.get(id)
      if (existing) clearTimeout(existing)
      setActive((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }))
      const timer = setTimeout(() => {
        timers.current.delete(id)
        setActive((prev) => {
          if (!(id in prev)) return prev
          const next = { ...prev }
          delete next[id]
          return next
        })
      }, durationMs)
      timers.current.set(id, timer)
    },
    [durationMs],
  )

  useEffect(() => {
    const map = timers.current
    return () => {
      for (const timer of map.values()) clearTimeout(timer)
      map.clear()
    }
  }, [])

  const isPressed = useCallback((id: string) => Boolean(active[id]), [active])
  return { pulse, isPressed, counts: active }
}

export type HotkeyPulses = ReturnType<typeof useHotkeyPulses>
