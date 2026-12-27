import type {
  AccountExport,
  DailyActivity,
  PlaceMistake,
  StatsSummary,
  TargetValue,
} from '../../src/shared/schemas.ts'
import { computeMistakePriority } from '../../src/shared/stats.ts'

export interface DailyRow {
  local_date: string
  total: number
  first_try: number
  mistakes: number
  revealed: number
}

export interface PlaceStatsRow {
  place_id: string
  target: TargetValue
  total_seen: number
  first_try_count: number
  mistake_count: number
  reveal_count: number
  wrong_attempts: number
  consecutive_clean: number
  last_missed_at: number | null
  last_seen_at: number
}

export interface TargetRow {
  target: TargetValue
  total: number
  first_try: number
  mistakes: number
}

export interface EventRow {
  place_id: string
  target: TargetValue
  level: 'easy' | 'hard' | 'expert'
  attempts: number
  revealed: number
  first_try: number
  local_date: string
  created_at: number
}

export function toDailyActivity(row: DailyRow): DailyActivity {
  return {
    date: row.local_date,
    total: Number(row.total),
    firstTry: Number(row.first_try),
    mistakes: Number(row.mistakes),
    revealed: Number(row.revealed),
  }
}

export function toPlaceMistake(row: PlaceStatsRow, nowMs: number): PlaceMistake {
  const mistake = {
    totalSeen: Number(row.total_seen),
    mistakeCount: Number(row.mistake_count),
    revealCount: Number(row.reveal_count),
    wrongAttempts: Number(row.wrong_attempts),
    consecutiveClean: Number(row.consecutive_clean),
    lastMissedAt: row.last_missed_at !== null ? Number(row.last_missed_at) : null,
  }
  return {
    ...mistake,
    placeId: row.place_id,
    target: row.target,
    firstTryCount: Number(row.first_try_count),
    lastSeenAt: Number(row.last_seen_at),
    priorityScore: computeMistakePriority(mistake, nowMs),
  }
}

// Les erreurs à revoir en premier d’abord.
export function byPriority(a: PlaceMistake, b: PlaceMistake) {
  return (
    b.priorityScore - a.priorityScore ||
    b.mistakeCount - a.mistakeCount ||
    (b.lastMissedAt ?? 0) - (a.lastMissedAt ?? 0)
  )
}

export function toTargetBreakdown(
  row: TargetRow | undefined,
  recurringCount: number,
): StatsSummary['byTarget'][TargetValue] {
  return {
    total: Number(row?.total ?? 0),
    firstTry: Number(row?.first_try ?? 0),
    mistakes: Number(row?.mistakes ?? 0),
    recurringCount,
  }
}

export function toEvent(row: EventRow): AccountExport['events'][number] {
  return {
    placeId: row.place_id,
    target: row.target,
    level: row.level,
    attempts: Number(row.attempts),
    revealed: row.revealed === 1,
    firstTry: row.first_try === 1,
    localDate: row.local_date,
    createdAt: Number(row.created_at),
  }
}
