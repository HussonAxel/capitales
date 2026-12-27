import type { ReactNode } from 'react'
import { useAppHotkeys, useFormatForAria, type AppHotkeyId } from '@tanstack/react-hotkeys'
import { HotkeyKeycaps } from '../../components/Keycap'
import type { HotkeyPulses } from '../shortcuts/useHotkeyPulses'

interface Props {
  id: AppHotkeyId
  pulses: HotkeyPulses
  label: string
  // Sans action, le bouton envoie le formulaire.
  run?: () => void
  disabled?: boolean
  className?: string
  // Ce qui remplace la touche quand le raccourci est désactivé.
  // Sans remplacement, le bouton disparaît.
  fallback?: ReactNode
}

export function CommandButton({
  id,
  pulses,
  label,
  run,
  disabled,
  className = '',
  fallback,
}: Props) {
  const { hotkey } = useAppHotkeys()[id]
  const formatForAria = useFormatForAria()
  const pressed = pulses.isPressed(id)
  if (!hotkey && run && !fallback) return null

  return (
    <button
      type={run ? 'button' : 'submit'}
      className={`command-item ${className} ${pressed ? 'lit' : ''}`}
      disabled={disabled}
      aria-keyshortcuts={formatForAria(hotkey)}
      onMouseDown={run && ((event) => event.preventDefault())}
      onClick={
        run &&
        (() => {
          pulses.pulse(id)
          run()
        })
      }
    >
      {hotkey ? <HotkeyKeycaps binding={hotkey} pressed={pressed} /> : fallback}
      <span>{label}</span>
    </button>
  )
}
