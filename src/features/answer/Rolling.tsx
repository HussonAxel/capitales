import { AnimatePresence, motion } from 'motion/react'

interface Props {
  value: string | number
  // Le sens d’où arrive la nouvelle valeur : 1 par le bas, -1 par le haut.
  direction: 1 | -1
  reducedMotion: boolean
}

// Une valeur courte qui roule quand elle change.
export function Rolling({ value, direction, reducedMotion }: Props) {
  if (reducedMotion) return value
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={value}
        className="rolling"
        initial={{ opacity: 0, y: direction * 8, filter: 'blur(2px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -direction * 8, filter: 'blur(2px)' }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  )
}
