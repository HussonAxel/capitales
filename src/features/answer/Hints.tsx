import { useLayoutEffect, useRef, type RefObject } from 'react'
import { ArrowRight, X } from 'lucide-react'
import { motion } from 'motion/react'
import { promptFor } from '../../game/answers'
import { letterHint } from '../../game/hints'
import { currentHelp, currentPlace, nearbyHint, type Game } from '../../game/quiz'
import { useLanguage } from '../../i18n/LanguageProvider'

interface Props {
  game: Game
  // Ce que le panneau pousse vers le bas.
  below: RefObject<HTMLElement | null>
  reducedMotion: boolean
}

// Ce que les erreurs ont appris, puis les indices. Les numéros sont ceux du globe.
export function Hints({ game, below, reducedMotion }: Props) {
  const { t, directory } = useLanguage()
  const panel = useRef<HTMLDivElement>(null)
  const previousHeight = useRef(0)
  // La saisie et la liste glissent à leur nouvelle place. Animer la hauteur
  // recalculerait la liste entière à chaque image.
  useLayoutEffect(() => {
    const height = panel.current!.offsetHeight
    const shift = height - previousHeight.current
    previousHeight.current = height
    if (!shift || reducedMotion) return
    below.current?.animate(
      { translate: [`0 ${-shift}px`, '0 0'] },
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    )
  })
  const { target } = game.settings
  const typing = game.phase === 'typing'
  const { hints, misses } = currentHelp(game)
  const missed = game.phase === 'correct' ? [] : misses
  const nearby = typing ? nearbyHint(game) : []
  const letter = typing && hints > 1 && letterHint(currentPlace(game, directory)[target])

  const pair = (id: string) => {
    const place = directory.byId[id]
    return (
      <>
        <span>{place[target]}</span>
        <ArrowRight size={13} aria-label={t.hints.goesWith} />
        <strong>{promptFor(target, place)}</strong>
      </>
    )
  }

  return (
    <div ref={panel} aria-live="polite">
      {(missed.length > 0 || nearby.length > 0 || letter) && (
        <motion.section
          className="hints"
          aria-label={t.hints.label}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {letter && (
            <p className="hint-letter">
              {t.hints.startsWith} <strong>{letter.letter}</strong>
              <span>{t.hints.letters(letter.count)}</span>
            </p>
          )}
          {missed.length > 0 && (
            <ul className="hint-misses" aria-label={t.hints.misses}>
              {missed.map((id) => (
                <li key={id}>
                  <X size={14} aria-hidden="true" /> {pair(id)}
                </li>
              ))}
            </ul>
          )}
          {nearby.length > 0 && (
            <>
              <p className="hint-title">{t.hints.nearby(target)}</p>
              <ol className="hint-nearby">
                {nearby.map((id, i) => (
                  <li key={id}>
                    <span className="hint-number" aria-hidden="true">
                      {i + 1}
                    </span>
                    {pair(id)}
                  </li>
                ))}
              </ol>
            </>
          )}
        </motion.section>
      )}
    </div>
  )
}
