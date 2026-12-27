import type { CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { Answer } from './useAnswer'
import type { Alignment } from './useAlignment'

interface Props {
  answer: Answer
  layout: Alignment
  fontSize: number
  mirrored: boolean
  liquidCaret: boolean
}

// Les calques animés posés sur le champ. Le vrai champ reste dessous.
export function InputEffects({ answer, layout, fontSize, mirrored, liquidCaret }: Props) {
  const { t } = useLanguage()
  const { query, typing, caret } = answer
  const { offset, gap, band } = layout
  const caretLeft = offset + gap + caret.width
  const placed = { left: offset + gap, fontSize }

  return (
    <>
      <AnimatePresence initial={false}>
        {!query && (
          <motion.span
            key="placeholder"
            className="animated-placeholder"
            aria-hidden="true"
            style={placed}
            initial={{ opacity: 0, x: -6, filter: 'blur(3px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, x: 10, filter: 'blur(3px)' }}
            transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {t.answer.placeholder}
          </motion.span>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {typing.evaporated && !query && (
          <motion.span
            key={typing.evaporated.id}
            className="evaporated-text"
            aria-hidden="true"
            style={placed}
            initial={{ opacity: 0.72, y: 0, filter: 'blur(0px)' }}
            animate={{ opacity: 0, y: -9, filter: 'blur(4px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
          >
            {typing.evaporated.text}
          </motion.span>
        )}
      </AnimatePresence>

      {mirrored && (
        <span
          className={`input-mirror ${band ? 'highlighted' : ''}`}
          aria-hidden="true"
          style={{ left: offset, paddingLeft: gap, fontSize }}
        >
          <span>{query.slice(0, typing.settledLength)}</span>
          {Array.from(query.slice(typing.settledLength), (char, i) => (
            <motion.span
              key={`${typing.wave}-${typing.settledLength + i}`}
              className="typed-char"
              initial={{ opacity: 0, y: 5, scale: 0.84, filter: 'blur(3px)' }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
              transition={{
                type: 'spring',
                stiffness: 650,
                damping: 27,
                mass: 0.48,
                delay: i * 0.016,
              }}
            >
              {char === ' ' ? '\u00A0' : char}
            </motion.span>
          ))}
        </span>
      )}

      {liquidCaret && (
        <motion.span
          className={`liquid-caret ${band ? 'on-beam' : ''} ${typing.active ? 'typing' : ''}`}
          aria-hidden="true"
          initial={false}
          animate={{
            x: caretLeft,
            height: Math.max(20, Math.round(fontSize * 1.06)),
            scaleY: typing.active ? 1.04 : 1,
          }}
          transition={{ type: 'spring', stiffness: 740, damping: 38, mass: 0.42 }}
        />
      )}

      {typing.ripple > 0 && (
        <span
          key={`ripple-${typing.ripple}`}
          className="entry-ripple"
          aria-hidden="true"
          style={{ '--caret-x': `${caretLeft}px` } as CSSProperties}
        />
      )}
    </>
  )
}
