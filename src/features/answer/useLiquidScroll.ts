import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react'

interface SpringState {
  raf: number
  position: number
  velocity: number
  target: number
  lastTime: number
  running: boolean
}

/**
 * Défilement fluide par ressort amorti (critically damped spring) pour la
 * navigation dans la liste des suggestions, au clavier ou par l’index.
 * Interruptible au doigt, à la molette ou par frappes répétées, et instantané
 * en mode mouvement réduit.
 */
export function useLiquidScroll(
  containerRef: RefObject<HTMLDivElement | null>,
  reducedMotion: boolean,
  active: boolean,
) {
  const spring = useRef<SpringState>({
    raf: 0,
    position: 0,
    velocity: 0,
    target: 0,
    lastTime: 0,
    running: false,
  })

  const stop = useCallback(() => {
    const state = spring.current
    if (state.raf) {
      cancelAnimationFrame(state.raf)
      state.raf = 0
    }
    state.running = false
    state.velocity = 0
  }, [])

  const snap = useCallback(
    (top: number) => {
      stop()
      const box = containerRef.current
      if (!box) return
      const clamped = Math.max(0, Math.min(top, Math.max(0, box.scrollHeight - box.clientHeight)))
      box.scrollTop = clamped
      spring.current.position = clamped
      spring.current.target = clamped
    },
    [containerRef, stop],
  )

  const scrollTo = useCallback(
    (targetTop: number) => {
      const box = containerRef.current
      if (!box) return
      const maxScroll = Math.max(0, box.scrollHeight - box.clientHeight)
      const clamped = Math.max(0, Math.min(targetTop, maxScroll))

      if (reducedMotion) {
        snap(clamped)
        return
      }

      const state = spring.current
      if (!state.running) {
        state.position = box.scrollTop
        state.velocity = 0
        state.lastTime = performance.now()
      }

      // Pour les grands sauts (ex. boucle haut <-> bas sur 195 entrées),
      // on resserre l'élan pour un défilement vif sans traîner.
      const distance = clamped - state.position
      if (Math.abs(distance) > 1400) {
        state.position = clamped - Math.sign(distance) * 520
        state.velocity = Math.sign(distance) * 1800
      }

      state.target = clamped
      if (state.running) return

      state.running = true
      const stiffness = 290
      const damping = 32

      const step = (now: number) => {
        const node = containerRef.current
        if (!node || !state.running) {
          stop()
          return
        }
        const dt = Math.min(0.032, Math.max(0.004, (now - state.lastTime) / 1000))
        state.lastTime = now

        const displacement = state.position - state.target
        const acceleration = -stiffness * displacement - damping * state.velocity
        state.velocity += acceleration * dt
        state.position += state.velocity * dt

        if (Math.abs(state.target - state.position) < 0.45 && Math.abs(state.velocity) < 6) {
          node.scrollTop = state.target
          state.position = state.target
          stop()
          return
        }

        node.scrollTop = state.position
        state.raf = requestAnimationFrame(step)
      }

      state.raf = requestAnimationFrame(step)
    },
    [containerRef, reducedMotion, snap, stop],
  )

  const scrollRowIntoView = useCallback(
    (row: HTMLElement | undefined, lineHeight: number) => {
      const box = containerRef.current
      if (!box || !row) return

      const maxScroll = Math.max(0, box.scrollHeight - box.clientHeight)
      if (maxScroll <= 0) return

      const state = spring.current
      const referenceTop = state.running ? state.target : box.scrollTop
      const padding = Math.min(
        lineHeight * 1.15,
        Math.max(0, (box.clientHeight - lineHeight) * 0.32),
      )
      const rowTop = row.offsetTop
      const rowBottom = rowTop + lineHeight

      if (rowTop < referenceTop + padding) {
        scrollTo(Math.max(0, rowTop - padding))
      } else if (rowBottom > referenceTop + box.clientHeight - padding) {
        scrollTo(Math.min(maxScroll, rowBottom - box.clientHeight + padding))
      }
    },
    [containerRef, scrollTo],
  )

  useEffect(() => {
    if (!active) {
      stop()
      return
    }
    const box = containerRef.current
    if (!box) return
    const interrupt = () => {
      if (spring.current.running) stop()
    }
    box.addEventListener('wheel', interrupt, { passive: true })
    box.addEventListener('touchstart', interrupt, { passive: true })
    box.addEventListener('pointerdown', interrupt, { passive: true })
    return () => {
      box.removeEventListener('wheel', interrupt)
      box.removeEventListener('touchstart', interrupt)
      box.removeEventListener('pointerdown', interrupt)
      stop()
    }
  }, [active, containerRef, stop])

  return useMemo(
    () => ({ scrollRowIntoView, scrollTo, snap, stop, isRunning: () => spring.current.running }),
    [scrollRowIntoView, scrollTo, snap, stop],
  )
}
