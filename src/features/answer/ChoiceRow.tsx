import { memo, type MouseEvent, type PointerEvent } from 'react'
import { Check, X } from 'lucide-react'
import { motion } from 'motion/react'
import { matchText, type Match } from '../../game/answers'
import { useLanguage } from '../../i18n/LanguageProvider'
import { MaskedMatch } from './DecryptedText'
import type { Alignment } from './useAlignment'

interface Props {
  item: Match
  index: number
  size: Alignment['sizes'][number]
  masked: boolean
  // Pourquoi la ligne est barrée, quand elle l’est.
  struckLabel?: string
  placed: boolean
  query: string
  // Écart avec la ligne choisie. Absent quand la liste ne se parcourt pas.
  distance?: number
  point: (index: number) => void
  choose: (answer: string) => void
}

export const ChoiceRow = memo(function ChoiceRow({
  item,
  index,
  size,
  masked,
  struckLabel,
  placed,
  query,
  distance,
  point,
  choose,
}: Props) {
  const { t } = useLanguage()
  const { before, hit, after } = item
  const active = distance === 0
  const Mark = placed ? Check : X
  // Seules les premières lignes sont animées : la liste peut en compter 195.
  const animated = index < 16
  const interactions = masked
    ? {
        role: 'listitem',
        'aria-label': t.answer.maskedMatch(before.length, hit, after.length),
      }
    : {
        role: 'option',
        'aria-selected': active,
        'aria-disabled': !!struckLabel,
        'aria-label': matchText(item),
        'aria-description': struckLabel,
        title: struckLabel,
        onPointerMove: struckLabel
          ? undefined
          : (event: PointerEvent) => {
              if (event.pointerType === 'mouse' && (event.movementX || event.movementY))
                point(index)
            },
        onMouseDown: (event: MouseEvent) => event.preventDefault(),
        onClick: struckLabel ? undefined : () => choose(matchText(item)),
      }

  return (
    <motion.div
      id={`choice-${index}`}
      className={`choice ${active ? 'active' : distance === 1 ? 'near' : ''}`}
      layout={animated ? 'position' : false}
      initial={animated ? { opacity: 0, y: 7 } : false}
      animate={animated ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.23, ease: [0.2, 0.75, 0.2, 1] }}
      {...interactions}
    >
      {masked ? (
        <MaskedMatch
          key={query}
          before={before.length}
          hit={hit}
          after={after.length}
          size={size}
        />
      ) : (
        <>
          <span className="before" style={{ fontSize: size.before + 'em' }}>
            {before}
          </span>
          <span className="hit" style={{ fontSize: size.hit + 'em' }}>
            {hit}
          </span>
          <span className="after" style={{ fontSize: size.after + 'em' }}>
            {after}
          </span>
          {struckLabel && <Mark className="placed-mark" size={19} aria-hidden="true" />}
        </>
      )}
    </motion.div>
  )
})
