const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

export function formatLocalDate(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatUtcDate(date: Date = new Date()): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseCalendarDateUtcMs(ymd: string): number | null {
  const match = DATE_RE.exec(ymd)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const ms = Date.UTC(year, month - 1, day)
  const check = new Date(ms)
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null
  }
  return ms
}

export function isValidCalendarDate(ymd: string): boolean {
  return parseCalendarDateUtcMs(ymd) !== null
}

/**
 * Accepte un écart maximal de ±1 jour calendaire par rapport à la date UTC du
 * serveur : couvre tous les fuseaux horaires (UTC−12 à UTC+14) tout en
 * empêchant de forger un streak dans le passé ou le futur.
 */
export function isWithinAllowedDateWindow(localDate: string, nowUtc: Date = new Date()): boolean {
  const clientMs = parseCalendarDateUtcMs(localDate)
  const serverMs = parseCalendarDateUtcMs(formatUtcDate(nowUtc))
  if (clientMs === null || serverMs === null) return false
  return Math.abs(clientMs - serverMs) <= DAY_MS
}

export function shiftCalendarDate(ymd: string, deltaDays: number): string {
  const ms = parseCalendarDateUtcMs(ymd)
  if (ms === null) return ymd
  return formatUtcDate(new Date(ms + deltaDays * DAY_MS))
}

export interface DailyStreakResult {
  readonly current: number
  readonly longest: number
  readonly activeToday: boolean
  readonly lastActiveDate: string | null
  readonly totalActiveDays: number
}

export function computeDailyStreak(
  activeDates: ReadonlyArray<string>,
  today: string,
): DailyStreakResult {
  const unique = Array.from(new Set(activeDates.filter(isValidCalendarDate))).sort()
  if (unique.length === 0) {
    return {
      current: 0,
      longest: 0,
      activeToday: false,
      lastActiveDate: null,
      totalActiveDays: 0,
    }
  }

  let longest = 1
  let run = 1
  for (let i = 1; i < unique.length; i++) {
    const prevMs = parseCalendarDateUtcMs(unique[i - 1])!
    const currMs = parseCalendarDateUtcMs(unique[i])!
    if (currMs - prevMs === DAY_MS) {
      run++
      if (run > longest) longest = run
    } else {
      run = 1
    }
  }

  const dateSet = new Set(unique)
  const activeToday = dateSet.has(today)
  const yesterday = shiftCalendarDate(today, -1)
  const anchor = activeToday ? today : dateSet.has(yesterday) ? yesterday : null

  let current = 0
  if (anchor) {
    let cursor = anchor
    while (dateSet.has(cursor)) {
      current++
      cursor = shiftCalendarDate(cursor, -1)
    }
  }

  return {
    current,
    longest,
    activeToday,
    lastActiveDate: unique[unique.length - 1] ?? null,
    totalActiveDays: unique.length,
  }
}

export interface PlaceMistakeMetrics {
  readonly totalSeen: number
  readonly mistakeCount: number
  readonly revealCount: number
  readonly wrongAttempts: number
  readonly consecutiveClean: number
  readonly lastMissedAt: number | null
}

/**
 * Score de priorité déterministe pour sélectionner les erreurs récurrentes à
 * réviser : favorise les lieux souvent manqués/révélés, récents, et décroît
 * dès que l’utilisateur enchaîne des bonnes réponses du premier coup.
 */
export function computeMistakePriority(metrics: PlaceMistakeMetrics, nowMs: number): number {
  if (metrics.mistakeCount <= 0) return 0
  const errorRate = metrics.totalSeen > 0 ? metrics.mistakeCount / metrics.totalSeen : 1
  const ageDays =
    metrics.lastMissedAt !== null ? Math.max(0, (nowMs - metrics.lastMissedAt) / DAY_MS) : 30
  const recencyBoost = 1 + 0.55 / (1 + ageDays / 7)
  const masteryDecay = 1 / (1 + metrics.consecutiveClean * 0.75)
  const weight =
    metrics.mistakeCount * 3.0 +
    metrics.revealCount * 1.7 +
    Math.min(metrics.wrongAttempts, 20) * 0.45 +
    errorRate * 4.5
  return Math.round(weight * recencyBoost * masteryDecay * 100) / 100
}

export interface RecurringCandidate {
  readonly placeId: string
  readonly target: 'capital' | 'country'
  readonly mistakeCount: number
  readonly priorityScore: number
  readonly lastMissedAt: number | null
}

export function selectRecurringPracticeDeck(
  candidates: ReadonlyArray<RecurringCandidate>,
  options: {
    readonly target: 'capital' | 'country'
    readonly size: number
  },
): string[] {
  const limit = Math.max(1, Math.min(50, Math.floor(options.size)))
  return candidates
    .filter((item) => item.target === options.target && item.mistakeCount > 0)
    .toSorted((a, b) => {
      if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore
      if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount
      return (b.lastMissedAt ?? 0) - (a.lastMissedAt ?? 0)
    })
    .slice(0, limit)
    .map((item) => item.placeId)
}

export interface CalendarCell {
  readonly date: string
  readonly total: number
  readonly firstTry: number
  readonly mistakes: number
  readonly isToday: boolean
}

export function buildCalendarDays(
  dailyHistory: ReadonlyArray<{
    readonly date: string
    readonly total: number
    readonly firstTry: number
    readonly mistakes: number
  }>,
  today: string,
  days = 35,
): CalendarCell[] {
  const byDate = new Map(dailyHistory.map((d) => [d.date, d]))
  const cells: CalendarCell[] = []
  for (let offset = -(days - 1); offset <= 0; offset++) {
    const date = shiftCalendarDate(today, offset)
    const entry = byDate.get(date)
    cells.push({
      date,
      total: entry?.total ?? 0,
      firstTry: entry?.firstTry ?? 0,
      mistakes: entry?.mistakes ?? 0,
      isToday: offset === 0,
    })
  }
  return cells
}
