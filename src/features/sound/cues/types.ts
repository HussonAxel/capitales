import type { Instruments } from '../synth/instruments'

export type CueKey = 'tap' | 'select' | 'toggle' | 'reveal' | 'wrong' | 'correct'

export interface CueParams {
  key: CueKey
  streak?: number
  last?: boolean
  direction?: number
  random?: () => number
}

export interface CueSpec {
  // Part du son envoyée dans la réverbération.
  room: number
  // Une répétition remplace le son précédent ou s’y ajoute.
  retrigger: 'replace' | 'stack'
  replaceFade?: number
  minIntervalMs?: number
  build: (b: Instruments, random: () => number) => void
}
