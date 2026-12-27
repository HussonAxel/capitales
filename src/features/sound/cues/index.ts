import { correct, reveal, wrong } from './answers'
import { select, tap, toggle } from './interface'
import type { CueKey, CueParams, CueSpec } from './types'

const cues: Record<CueKey, (params: CueParams) => CueSpec> = {
  correct,
  wrong,
  reveal,
  toggle,
  select,
  tap,
}

export function specFor(params: CueParams): CueSpec {
  return cues[params.key](params)
}
