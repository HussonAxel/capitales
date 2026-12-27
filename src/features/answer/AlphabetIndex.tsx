import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { AnimatePresence, motion, type Transition } from 'motion/react'
import type { LetterAnchor } from '../../game/answers'
import { useTimer } from '../../hooks/useTimer'
import { useLanguage } from '../../i18n/LanguageProvider'
import { Rolling } from './Rolling'

interface Props {
  letters: LetterAnchor[]
  activeIndex: number
  columns: number
  width: number
  jump: (index: number) => void
  inputRef: RefObject<HTMLInputElement | null>
  glide: Transition
  reducedMotion: boolean
}

export function AlphabetIndex({
  letters,
  activeIndex,
  columns,
  width,
  jump,
  inputRef,
  glide,
  reducedMotion,
}: Props) {
  const { t } = useLanguage()
  const [preview, setPreview] = useState<number | null>(null)
  const timer = useTimer()
  const rows = Math.ceil(letters.length / columns)
  const current = letters.findLastIndex(({ index }) => index <= activeIndex)
  const previous = useRef(current)
  const direction = current < previous.current ? -1 : 1
  useEffect(() => {
    previous.current = current
  }, [current])

  // La bulle reste entière en face des premières et des dernières lettres.
  const previewTop = (index: number) =>
    `clamp(20px, ${(((index % rows) + 0.5) * 100) / rows}%, 100% - 20px)`

  function select(index: number) {
    const anchor = letters[index]
    if (!anchor || anchor.availableIndex < 0) return
    jump(anchor.availableIndex)
    setPreview(index)
    timer.schedule(() => setPreview(null), 550)
  }

  // La capture permet de continuer à glisser même en sortant de la colonne.
  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const cell = (ratio: number, count: number) =>
      Math.max(0, Math.min(count - 1, Math.floor(ratio * count)))
    const column = cell((event.clientX - box.left) / box.width, columns)
    const row = cell((event.clientY - box.top) / box.height, rows)
    const index = Math.min(letters.length - 1, column * rows + row)
    if (index !== preview || event.type === 'pointerdown') select(index)
  }

  // Une seule étape de tabulation pour l’index entier.
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      Home: 0,
      End: letters.length - 1,
    }
    if (event.key === 'Escape') return inputRef.current?.focus({ preventScroll: true })
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    const direction = event.key === 'ArrowUp' || event.key === 'End' ? -1 : 1
    let next = keys[event.key]
    while (letters[next]?.availableIndex < 0) next += direction
    if (!letters[next]) return
    select(next)
    event.currentTarget.parentElement
      ?.querySelectorAll('button')
      [next].focus({ preventScroll: true })
  }

  return (
    <div
      role="group"
      aria-label={t.answer.indexLabel}
      className="alphabet-index"
      style={{ width, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        if (event.pointerType === 'mouse') inputRef.current?.focus({ preventScroll: true })
        point(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) point(event)
      }}
    >
      {current >= 0 && (
        // Une case de la grille, donc 100 % de déplacement par lettre. La
        // pastille porte sa lettre pour rester lisible pendant le trajet.
        <motion.div
          className="letter-indicator"
          aria-hidden="true"
          style={{ width: `${100 / columns}%`, height: `${100 / rows}%` }}
          initial={false}
          animate={{
            x: `${Math.floor(current / rows) * 100}%`,
            y: `${(current % rows) * 100}%`,
          }}
          transition={glide}
        >
          <span>
            <Rolling
              value={letters[current].letter}
              direction={direction}
              reducedMotion={reducedMotion}
            />
          </span>
        </motion.div>
      )}
      {letters.map(({ letter, availableIndex }, index) => (
        <button
          key={letter}
          type="button"
          tabIndex={index === current ? 0 : -1}
          aria-label={t.answer.jumpToLetter(letter)}
          aria-current={index === current ? 'true' : undefined}
          aria-disabled={availableIndex < 0}
          onKeyDown={(event) => navigate(event, index)}
          onClick={(event) => {
            // Le pointeur est déjà traité au contact. Reste l’activation clavier ou vocale.
            if (event.detail || availableIndex < 0) return
            select(index)
            inputRef.current?.focus({ preventScroll: true })
          }}
        >
          <span>{letter}</span>
        </button>
      ))}
      <AnimatePresence>
        {preview !== null && letters[preview] && (
          <motion.span
            className="letter-preview"
            aria-hidden="true"
            style={{ y: '-50%', originX: 1 }}
            initial={{ opacity: 0, scale: 0.82, top: previewTop(preview) }}
            animate={{ opacity: 1, scale: 1, top: previewTop(preview) }}
            exit={{ opacity: 0, scale: 0.82 }}
            transition={glide}
          >
            <Rolling
              value={letters[preview].letter}
              direction={direction}
              reducedMotion={reducedMotion}
            />
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  )
}
