import { useCallback, useState } from 'react'
import { useTimer } from '../../hooks/useTimer'

export interface EditOptions {
  // La complétion fait apparaître ses lettres en cascade.
  cascade?: boolean
  // L’effacement complet laisse le texte s’évaporer.
  evaporate?: boolean
}

// L’état des animations de frappe : lettres en vol, ondulation, texte effacé.
export function useTypingEffects(reducedMotion: boolean) {
  const [active, setActive] = useState(false)
  const [ripple, setRipple] = useState(0)
  const [settledLength, setSettledLength] = useState(0)
  const [wave, setWave] = useState(0)
  const [evaporated, setEvaporated] = useState<{ id: number; text: string } | null>(null)
  const activity = useTimer()
  const settling = useTimer()
  const evaporation = useTimer()

  const reset = useCallback((length: number) => {
    setSettledLength(length)
    setEvaporated(null)
  }, [])

  const play = useCallback(
    (previous: string, value: string, { cascade, evaporate }: EditOptions = {}) => {
      settling.cancel()
      if (reducedMotion) {
        setSettledLength(value.length)
        return
      }

      if (evaporate && previous.trim()) {
        setEvaporated({ id: Date.now(), text: previous })
        evaporation.schedule(() => setEvaporated(null), 220)
      }

      if (value.length > previous.length && value.startsWith(previous)) {
        const added = value.length - previous.length
        const stagger = cascade ? Math.min(added, 12) * 18 : Math.min(added, 4) * 14
        setSettledLength(previous.length)
        setWave((n) => n + 1)
        settling.schedule(() => setSettledLength(value.length), 185 + stagger)
      } else {
        setSettledLength(value.length)
      }

      setActive(true)
      setRipple((n) => n + 1)
      activity.schedule(() => setActive(false), 430)
    },
    [activity, evaporation, reducedMotion, settling],
  )

  return { active, ripple, settledLength, wave, evaporated, reset, play }
}

export type TypingEffects = ReturnType<typeof useTypingEffects>
