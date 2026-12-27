import { idsIn, regions, type Region } from '../data/places'
import type { Target } from './answers'
import { defaults, levels, type Level, type Settings } from './quiz'

const targets: readonly Target[] = ['capital', 'country']

function isRegion(value: string): value is Region {
  return (regions as readonly string[]).includes(value)
}

function isLevel(value: string): value is Level {
  return (levels as readonly string[]).includes(value)
}

function isTarget(value: string): value is Target {
  return (targets as readonly string[]).includes(value)
}

function parseSize(value: string): Settings['size'] | null {
  if (value === '10') return 10
  if (value === '20') return 20
  if (value === 'all') return 'all'
  return null
}

function parseBoolean(value: string): boolean | null {
  if (value === '1' || value === 'true') return true
  if (value === '0' || value === 'false') return false
  return null
}

export function normalizeSettings(settings: Settings): Settings {
  if (settings.size === 20 && idsIn(settings).length < 20) {
    return { ...settings, size: 'all' }
  }
  return settings
}

export function sameSettings(a: Settings, b: Settings): boolean {
  return (
    a.region === b.region &&
    a.unOnly === b.unOnly &&
    a.target === b.target &&
    a.level === b.level &&
    a.size === b.size &&
    a.speedrun === b.speedrun
  )
}

/**
 * Lit une configuration de partie depuis la chaîne de requête (`?region=...&level=...`).
 * Retourne `null` s’il n’y a aucun paramètre de configuration valide (ex. `/?verified=1`),
 * afin de préserver la partie sauvegardée dans le navigateur.
 */
export function parseSettingsFromSearch(search: string): Settings | null {
  if (!search) return null
  const params = new URLSearchParams(search)
  const next: Settings = { ...defaults }
  let matched = false

  const target = params.get('target')?.trim().toLowerCase()
  if (target && isTarget(target)) {
    next.target = target
    matched = true
  }

  const region = params.get('region')?.trim().toLowerCase()
  if (region && isRegion(region)) {
    next.region = region
    matched = true
  }

  const unRaw = params.get('un')?.trim().toLowerCase()
  const unOnly = unRaw ? parseBoolean(unRaw) : null
  if (unOnly !== null) {
    next.unOnly = unOnly
    matched = true
  }

  const level = params.get('level')?.trim().toLowerCase()
  if (level && isLevel(level)) {
    next.level = level
    matched = true
  }

  const sizeRaw = params.get('size')?.trim().toLowerCase()
  const size = sizeRaw ? parseSize(sizeRaw) : null
  if (size !== null) {
    next.size = size
    matched = true
  }

  const speedrunRaw = params.get('speedrun')?.trim().toLowerCase()
  const speedrun = speedrunRaw ? parseBoolean(speedrunRaw) : null
  if (speedrun !== null) {
    next.speedrun = speedrun
    matched = true
  }

  return matched ? normalizeSettings(next) : null
}

/**
 * Formate la configuration en paramètres d’URL.
 * - `full = false` (barre d’adresse) : omet les valeurs par défaut pour garder `/` propre.
 * - `full = true` (lien partagé) : inclut tous les réglages pour garantir la même config
 *   chez le destinataire quelle que soit sa partie sauvegardée.
 */
export function formatSettingsSearch(
  rawSettings: Settings,
  { full = false }: { full?: boolean } = {},
): string {
  const settings = normalizeSettings(rawSettings)
  const params = new URLSearchParams()

  if (full || settings.target !== defaults.target) params.set('target', settings.target)
  if (full || settings.region !== defaults.region) params.set('region', settings.region)
  if (settings.unOnly) params.set('un', '1')
  if (full || settings.level !== defaults.level) params.set('level', settings.level)
  if (full || settings.size !== defaults.size) params.set('size', String(settings.size))
  if (settings.speedrun) params.set('speedrun', '1')

  const query = params.toString()
  return query ? `?${query}` : ''
}

export function buildShareUrl(settings: Settings, origin?: string): string {
  const base =
    origin ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://capitule.axelhsn.fr')
  return `${base.replace(/\/$/, '')}/${formatSettingsSearch(settings, { full: true })}`
}

export async function copyShareUrl(settings: Settings): Promise<boolean> {
  const url = buildShareUrl(settings)
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url)
      return true
    }
  } catch {
    // Repli ci-dessous si l’API Clipboard est refusée.
  }

  try {
    const area = document.createElement('textarea')
    area.value = url
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(area)
    return copied
  } catch {
    return false
  }
}
