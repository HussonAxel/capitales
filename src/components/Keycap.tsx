import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  useFormatForDisplay,
  type AppHotkeyBinding,
  type DisplayHotkey,
} from '@tanstack/react-hotkeys'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CornerDownLeft } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useLanguage } from '../language'

function renderGlyph(label: string): { content: ReactNode; nudge: { x: number; y: number } } {
  switch (label) {
    case '↑':
      return { content: <ArrowUp aria-hidden="true" />, nudge: { x: 0, y: -1.5 } }
    case '↓':
      return { content: <ArrowDown aria-hidden="true" />, nudge: { x: 0, y: 1.5 } }
    case '←':
      return { content: <ArrowLeft aria-hidden="true" />, nudge: { x: -1.5, y: 0 } }
    case '→':
      return { content: <ArrowRight aria-hidden="true" />, nudge: { x: 1.5, y: 0 } }
    case '↵':
      return { content: <CornerDownLeft aria-hidden="true" />, nudge: { x: -1.2, y: 1.2 } }
    case 'Tab':
      return { content: 'Tab', nudge: { x: 1.4, y: 0 } }
    default:
      return { content: label, nudge: { x: 0, y: 0 } }
  }
}

export function Keycap({
  label,
  pressed = false,
  className = '',
}: {
  label: string
  pressed?: boolean
  className?: string
}) {
  const reduced = useReducedMotion()
  const { content, nudge } = renderGlyph(label)
  const wide = label.length > 1

  return (
    <motion.kbd
      className={`keycap ${wide ? 'wide' : ''} ${pressed ? 'pressed' : ''} ${className}`.trim()}
      animate={pressed && !reduced ? { y: 2, scale: 0.92 } : { y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 720, damping: 24, mass: 0.55 }}
    >
      <motion.span
        className="keycap-glyph"
        animate={pressed && !reduced ? nudge : { x: 0, y: 0 }}
        transition={{ type: 'spring', stiffness: 760, damping: 22 }}
      >
        {content}
      </motion.span>
    </motion.kbd>
  )
}

export function HotkeyKeycaps({
  binding,
  pressed = false,
  fallback,
  className = '',
}: {
  binding: AppHotkeyBinding | DisplayHotkey | null | undefined
  pressed?: boolean
  fallback?: string
  className?: string
}) {
  const { t } = useLanguage()
  const formatForDisplay = useFormatForDisplay()

  if (!binding) {
    return fallback ? <span className="hotkey-unbound">{fallback}</span> : null
  }

  const formatted = formatForDisplay(binding as DisplayHotkey, { parts: true })
  const steps: string[][] = Array.isArray(formatted[0])
    ? (formatted as string[][])
    : [formatted as string[]]

  return (
    <span className={`keycap-group ${className}`.trim()} dir="ltr">
      {steps.map((parts, stepIndex) => (
        <span key={stepIndex} className="keycap-chord">
          {stepIndex > 0 && (
            <span className="keycap-then" aria-hidden="true">
              {t.shortcuts.then}
            </span>
          )}
          {parts.map((part, partIndex) => (
            <Keycap key={`${stepIndex}-${partIndex}-${part}`} label={part} pressed={pressed} />
          ))}
        </span>
      ))}
    </span>
  )
}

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
