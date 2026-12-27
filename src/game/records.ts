import type { Settings } from './quiz'

const storageKey = 'meridien:records:v1'

// Deux séries ne se comparent que si tous leurs réglages sont les mêmes. Les
// records d’avant les nations et territoires restent ceux des États de l’ONU.
function recordKey({ target, region, unOnly, level, size }: Settings) {
  return [target, region, level, size, ...(unOnly ? [] : ['all'])].join(':')
}

function readRecords(): Record<string, unknown> {
  try {
    const records = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return records && typeof records === 'object' && !Array.isArray(records) ? records : {}
  } catch {
    return {}
  }
}

export function bestTime(settings: Settings): number | undefined {
  const time = readRecords()[recordKey(settings)]
  return typeof time === 'number' && Number.isFinite(time) ? time : undefined
}

// Garde le temps s’il bat le record. Un stockage bloqué n’empêche pas de jouer.
export function recordTime(settings: Settings, time: number) {
  const best = bestTime(settings)
  // Une horloge système reculée donnerait un temps nul, imbattable ensuite.
  if (time <= 0 || (best !== undefined && best <= time)) return
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ ...readRecords(), [recordKey(settings)]: time }),
    )
  } catch {
    // Le temps reste affiché dans le bilan.
  }
}
