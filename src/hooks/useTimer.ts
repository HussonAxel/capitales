import { useCallback, useEffect, useMemo, useRef } from 'react'

// Un minuteur qui remplace le précédent et s’arrête avec le composant.
export function useTimer() {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const cancel = useCallback(() => clearTimeout(timer.current), [])
  const schedule = useCallback(
    (run: () => void, delay: number) => {
      cancel()
      timer.current = setTimeout(run, delay)
    },
    [cancel],
  )
  useEffect(() => cancel, [cancel])
  return useMemo(() => ({ schedule, cancel }), [schedule, cancel])
}
