import { afterEach, describe, expect, it } from 'vitest'
import { defaults, startGame, type Game, type Settings } from './quiz'
import { buildShareUrl, formatSettingsSearch, parseSettingsFromSearch, sameSettings } from './share'
import { restore, save } from './storage'

function installMemoryStorage() {
  const data = new Map<string, string>()
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
    removeItem: (key: string) => {
      data.delete(key)
    },
    clear: () => {
      data.clear()
    },
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size
    },
  }
  Object.defineProperty(globalThis, 'localStorage', {
    value: storage,
    configurable: true,
  })
  return storage
}

afterEach(() => {
  delete (globalThis as Record<string, unknown>).localStorage
})

describe('partage de configuration par URL', () => {
  it('sérialise et relit tous les réglages d’une partie', () => {
    const custom: Settings = {
      target: 'country',
      region: 'europe',
      unOnly: true,
      level: 'expert',
      size: 20,
      speedrun: true,
    }

    const compact = formatSettingsSearch(custom)
    expect(compact).toBe('?target=country&region=europe&un=1&level=expert&size=20&speedrun=1')
    expect(parseSettingsFromSearch(compact)).toEqual(custom)

    // Par défaut, l’adresse reste propre sur `/` mais le lien partagé reste explicite.
    expect(formatSettingsSearch(defaults)).toBe('')
    const fullDefault = buildShareUrl(defaults, 'https://capitule.axelhsn.fr')
    expect(fullDefault).toBe(
      'https://capitule.axelhsn.fr/?target=capital&region=world&level=easy&size=10',
    )
    expect(parseSettingsFromSearch(new URL(fullDefault).search)).toEqual(defaults)
  })

  it('ignore les paramètres inconnus ou invalides et normalise la taille d’une petite zone', () => {
    expect(parseSettingsFromSearch('')).toBeNull()
    expect(parseSettingsFromSearch('?verified=1')).toBeNull()
    expect(parseSettingsFromSearch('?region=mars&level=god&size=999&speedrun=maybe')).toBeNull()

    // Paramètre partiel : complète avec `defaults`, pas avec un état arbitraire.
    expect(parseSettingsFromSearch('?region=oceania&un=1&size=20&foo=bar')).toEqual({
      target: 'capital',
      region: 'oceania',
      unOnly: true,
      level: 'easy',
      size: 'all',
      speedrun: false,
    })
    // Avec les territoires, l’Océanie a plus de vingt fiches.
    expect(parseSettingsFromSearch('?region=oceania&size=20')?.size).toBe(20)
  })

  it('conserve la partie en cours au rechargement mais applique une nouvelle config partagée', () => {
    installMemoryStorage()

    const europeHard: Settings = {
      target: 'capital',
      region: 'europe',
      unOnly: false,
      level: 'hard',
      size: 20,
      speedrun: true,
    }
    const inProgress: Game = {
      ...startGame(europeHard),
      clock: { startedAt: 1_700_000_000_000 },
    }
    save(inProgress)

    // Rechargement (F5) sur la même URL : on garde la série et le chrono.
    const reloaded = restore(formatSettingsSearch(europeHard))
    expect(reloaded.deck).toEqual(inProgress.deck)
    expect(reloaded.clock).toEqual(inProgress.clock)

    // Ouverture d’un lien partagé différent : démarre immédiatement avec la config du lien.
    const shared = restore('?target=country&region=asia&level=expert&size=all')
    expect(sameSettings(shared.settings, europeHard)).toBe(false)
    expect(shared.settings).toEqual({
      target: 'country',
      region: 'asia',
      unOnly: false,
      level: 'expert',
      size: 'all',
      speedrun: false,
    })
    expect(shared.results).toEqual([])
    expect(shared.review).toBe(false)
    expect(shared.clock).toBeUndefined()

    // Même un lien explicitement réglé par défaut remplace une config personnalisée locale.
    const backToDefault = restore('?target=capital&region=world&level=easy&size=10')
    expect(backToDefault.settings).toEqual(defaults)
  })
})
