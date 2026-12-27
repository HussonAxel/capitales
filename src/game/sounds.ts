import { defineCue, glass, isEnabled, play, setEnabled } from '@anaarsonist/ruido'

const preference = 'meridien:sound:v1'

try {
  setEnabled(localStorage.getItem(preference) !== 'off')
} catch {
  // Les sons restent utilisables si le stockage est bloqué.
}

// Chaque soumission rejoue l'attaque, même si le son précédent résonne encore.
const miss = defineCue({
  layers: glass.cues.error.layers,
  minInterval: 0,
  vary: { pitch: 0.025, level: 0.035 },
})

export const sounds = {
  enabled: isEnabled,
  toggle() {
    const enabled = !isEnabled()
    setEnabled(enabled)
    if (enabled) play('toggle', { volume: 0.42 })
    try {
      localStorage.setItem(preference, enabled ? 'on' : 'off')
    } catch {
      // Dans ce cas, le réglage ne vaut que pour la session en cours.
    }
    return enabled
  },
  wrong() {
    play(miss, { volume: 0.54, stretch: 0.78 })
  },
  correct(streak: number, last: boolean) {
    play('success', {
      volume: 0.55,
      pitch: Math.min(5, Math.max(0, streak - 1)) - 3,
      emphasis: last || (streak > 0 && streak % 5 === 0) ? 'strong' : 'normal',
    })
  },
  reveal() {
    play('open', { volume: 0.44, pitch: -4, stretch: 1.15 })
  },
  select() {
    play('select', { volume: 0.3 })
  },
  tap() {
    play('tap', { volume: 0.32, emphasis: 'subtle' })
  },
}
