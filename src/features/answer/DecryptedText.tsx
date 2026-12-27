import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'motion/react'

const symbols = '0123456789!?#%&*+<>=/@'
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz' + symbols

function sample(from: string) {
  return from[Math.floor(Math.random() * from.length)]
}

// Un masque ne reçoit que des longueurs. Même le dernier caractère isolé
// reste indéchiffrable, puisqu'au moins un symbole est conservé.
function noise(length: number) {
  if (!length) return ''
  const marker = Math.floor(Math.random() * length)
  return Array.from({ length }, (_, i) => sample(i === marker ? symbols : alphabet)).join('')
}

// Au fil des cycles, les caractères se fixent l'un après l'autre. Le texte
// cible est soit un masque aléatoire, soit la solution déjà validée.
function useDecryption(target: string, active: boolean, replay: number) {
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(() => noise(target.length))
  useEffect(() => {
    if (!active || reduced || !target.length) return
    const cycles = Math.min(20, 9 + target.length)
    let step = 0
    const timer = setInterval(() => {
      step++
      const fixed = Math.floor((target.length * Math.max(0, step - 4)) / (cycles - 4))
      setDisplay(target.slice(0, fixed) + noise(target.length - fixed))
      if (step === cycles) clearInterval(timer)
    }, 52)
    return () => clearInterval(timer)
  }, [active, reduced, replay, target])
  return reduced ? target : display
}

interface MaskedProps {
  before: number
  hit: string
  after: number
  size: { before: number; hit: number; after: number }
}

export function MaskedMatch({ before, hit, after, size }: MaskedProps) {
  const row = useRef<HTMLSpanElement>(null)
  const visible = useInView(row)
  const [mask] = useState(() => noise(before) + noise(after))
  const [replay, setReplay] = useState(0)
  const display = useDecryption(mask, visible, replay)

  return (
    <span
      ref={row}
      className="masked-word"
      aria-hidden="true"
      onPointerEnter={() => setReplay((n) => n + 1)}
    >
      <span className="before cipher" style={{ fontSize: size.before + 'em' }}>
        {display.slice(0, before)}
      </span>
      <span className="hit" style={{ fontSize: size.hit + 'em' }}>
        {hit}
      </span>
      <span className="after cipher" style={{ fontSize: size.after + 'em' }}>
        {display.slice(before)}
      </span>
    </span>
  )
}

export function DecryptedText({ text, fontSize }: { text: string; fontSize: number }) {
  const [replay, setReplay] = useState(0)
  const display = useDecryption(text, true, replay)
  return (
    <span
      className="solution"
      aria-hidden="true"
      style={{ fontSize }}
      onPointerEnter={() => setReplay((n) => n + 1)}
    >
      {Array.from(text, (letter, i) => (
        <span key={i} className="slot" data-letter={letter}>
          <span className={display[i] === letter ? '' : 'cycling'}>
            {letter === ' ' ? ' ' : display[i]}
          </span>
        </span>
      ))}
    </span>
  )
}
