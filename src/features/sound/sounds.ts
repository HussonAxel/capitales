import { play } from './play'
import { setSoundEnabled, soundEnabled, subscribe } from './preference'
import { stopAllVoices } from './voices'

// Les sons du jeu, tels que le reste de l’application les utilise.
export const sounds = {
  enabled: soundEnabled,
  subscribe,
  toggle() {
    setSoundEnabled(!soundEnabled())
    if (soundEnabled()) play({ key: 'toggle' })
    else stopAllVoices()
    return soundEnabled()
  },
  wrong: () => play({ key: 'wrong' }),
  correct: (streak: number, last: boolean) => play({ key: 'correct', streak, last }),
  reveal: () => play({ key: 'reveal' }),
  select: (direction?: number) => play({ key: 'select', direction }),
  tap: () => play({ key: 'tap' }),
}
