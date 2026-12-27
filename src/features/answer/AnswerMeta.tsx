import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import type { Target } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'

export function WrongAttempt({ attempt }: { attempt: number }) {
  const { t } = useLanguage()
  return (
    <span className="answer-meta incorrect" aria-hidden="true">
      <X size={18} /> {t.answer.attempt(attempt)} <span>· {t.answer.retry}</span>
    </span>
  )
}

interface CountProps {
  count: number
  target: Target
  reducedMotion: boolean
}

export function MatchPosition({
  current,
  count,
  target,
  blocked,
}: {
  current: number
  count: number
  target: Target
  blocked: boolean
}) {
  const { t } = useLanguage()
  return (
    <span className="answer-meta match-position" role="status">
      {blocked && count > 0 && (
        <span className="placed-label">{t.answer.alreadyPlaced(target)}</span>
      )}
      <span className="sr-only">
        {t.answer.position(current, count)} {t.answer.count(target, count)}
      </span>
      <span aria-hidden="true">
        <strong>{current}</strong> / {count}
      </span>
    </span>
  )
}

export function MatchCount({ count, target, reducedMotion }: CountProps) {
  const { t } = useLanguage()
  const previous = useRef(0)
  const direction = count > previous.current ? -1 : 1
  useEffect(() => {
    previous.current = count
  }, [count])

  return (
    <span className="answer-meta" aria-live="polite">
      <span className="meta-count">
        {reducedMotion ? (
          count
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={count}
              className="meta-digit"
              initial={{ opacity: 0, y: direction * 8, filter: 'blur(2px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -direction * 8, filter: 'blur(2px)' }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        )}
      </span>{' '}
      {t.answer.count(target, count)}
    </span>
  )
}
