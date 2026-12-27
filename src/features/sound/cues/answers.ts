import { semitoneRatio, vary } from '../synth/math'
import type { CueParams, CueSpec } from './types'

// Gamme majeure montante pour les séries, bornée dans un registre doux et lisible.
const STREAK_SEMITONES = [0, 2, 4, 5, 7, 9] as const

export function correct(params: CueParams): CueSpec {
  const streak = params.streak ?? 1
  const strong = Boolean(params.last || (streak > 0 && streak % 5 === 0))
  const step = Math.min(STREAK_SEMITONES.length - 1, Math.max(0, streak - 1))
  const base = 523.25 * semitoneRatio(STREAK_SEMITONES[step])
  return {
    room: strong ? 0.18 : 0.15,
    retrigger: 'stack',
    build(b) {
      if (strong) {
        // Arpège lumineux (fondamentale → tierce → quinte → octave) + assise grave douce.
        b.tone({
          freq: base * 0.5,
          waveform: 'triangle',
          attack: 0.02,
          decay: 0.58,
          peak: 0.17,
          offset: 0.008,
        })
        b.chime({
          freq: base,
          peak: 0.37,
          decay: 0.54,
          pan: -0.2,
          brightness: 1.0,
          mallet: 0.08,
        })
        b.chime({
          freq: base * 1.25,
          peak: 0.33,
          decay: 0.56,
          offset: 0.048,
          pan: -0.04,
          brightness: 1.0,
          mallet: 0.068,
        })
        b.chime({
          freq: base * 1.5,
          peak: 0.35,
          decay: 0.64,
          offset: 0.096,
          pan: 0.14,
          brightness: 1.05,
          mallet: 0.068,
        })
        b.chime({
          freq: base * 2,
          peak: 0.28,
          decay: 0.76,
          offset: 0.144,
          pan: 0.24,
          brightness: 0.9,
          mallet: 0.052,
          shimmer: true,
        })
      } else {
        // Quinte montante claire et cristalline.
        b.chime({
          freq: base,
          peak: 0.38,
          decay: 0.48,
          pan: -0.14,
          brightness: 1.0,
          mallet: 0.078,
        })
        b.chime({
          freq: base * 1.5,
          peak: 0.35,
          decay: 0.58,
          offset: 0.062,
          pan: 0.16,
          brightness: 1.05,
          mallet: 0.068,
          shimmer: true,
        })
      }
    },
  }
}

export function wrong(): CueSpec {
  return {
    room: 0.07,
    retrigger: 'replace',
    replaceFade: 0.018,
    // Chaque nouvelle tentative rejoue l'attaque immédiatement, même en rafale.
    minIntervalMs: 0,
    build(b, random) {
      const pitch = vary(0.018, random)
      const level = vary(0.03, random)
      // Double pulsation bois/marimba descendante : ferme, lisible, sans agressivité.
      b.tone({
        freq: 165 * pitch,
        glideTo: 102 * pitch,
        glideTime: 0.034,
        attack: 0.002,
        decay: 0.065,
        peak: 0.19 * level,
      })
      b.wood({
        freq: 330 * pitch,
        peak: 0.34 * level,
        decay: 0.16,
        pan: -0.08,
        mallet: 0.11 * level,
      })
      b.wood({
        freq: 247 * pitch,
        peak: 0.36 * level,
        decay: 0.22,
        offset: 0.076,
        pan: 0.08,
        mallet: 0.1 * level,
      })
    },
  }
}

export function reveal(): CueSpec {
  return {
    room: 0.15,
    retrigger: 'replace',
    replaceFade: 0.03,
    build(b) {
      // Deux notes douces qui dévoilent la réponse + souffle d'air discret en arrière-plan.
      b.noise({
        color: 'pink',
        filterType: 'bandpass',
        freq: 1700,
        glideTo: 3400,
        glideTime: 0.16,
        q: 1.1,
        attack: 0.022,
        decay: 0.14,
        peak: 0.042,
      })
      b.chime({
        freq: 659.25,
        peak: 0.29,
        decay: 0.29,
        attack: 0.006,
        pan: -0.12,
        brightness: 0.65,
        mallet: 0.032,
      })
      b.chime({
        freq: 493.88,
        peak: 0.31,
        decay: 0.43,
        attack: 0.008,
        offset: 0.078,
        pan: 0.14,
        brightness: 0.55,
        mallet: 0.026,
      })
    },
  }
}
