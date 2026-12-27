import { useEffect, useState } from 'react'
import { AlertCircle, Check, Info, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useLanguage } from '../i18n/LanguageProvider'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastAction {
  readonly label: string
  readonly onClick: () => void
}

interface Props {
  open: boolean
  tone: ToastTone
  message: string
  action?: ToastAction
  durationMs?: number | null
  onClose: () => void
}

const ICONS = {
  success: Check,
  error: AlertCircle,
  info: Info,
} as const

export function Toast({
  open,
  tone,
  message,
  action,
  durationMs = tone === 'error' ? null : 5500,
  onClose,
}: Props) {
  const { t } = useLanguage()
  const [paused, setPaused] = useState(false)
  const Icon = ICONS[tone]

  useEffect(() => {
    if (!open || !durationMs || paused) return
    const timer = window.setTimeout(onClose, durationMs)
    return () => window.clearTimeout(timer)
  }, [open, durationMs, paused, onClose, message])

  return (
    <div className="toast-viewport" aria-live={tone === 'error' ? 'assertive' : 'polite'}>
      <AnimatePresence>
        {open && (
          <motion.div
            key={`${tone}:${message}`}
            className={`toast toast-${tone}`}
            role={tone === 'error' ? 'alert' : 'status'}
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <span className="toast-badge" aria-hidden="true">
              <Icon size={15} strokeWidth={2.4} />
            </span>
            <span className="toast-message">{message}</span>
            {action && (
              <button type="button" className="toast-action" onClick={action.onClick}>
                {action.label}
              </button>
            )}
            <button type="button" className="toast-close" aria-label={t.close} onClick={onClose}>
              <X size={15} strokeWidth={2} />
            </button>
            {durationMs && (
              <span
                className={`toast-timer ${paused ? 'paused' : ''}`}
                style={{ animationDuration: `${durationMs}ms` }}
                aria-hidden="true"
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
