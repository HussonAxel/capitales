import { Context, Effect, Layer } from 'effect'
import {
  DatabaseError,
  ValidationError,
  type AccountExport,
  type DailyActivity,
  type PlaceMistake,
  type RecordAnswerInput,
  type RecordResultResponse,
  type StatsSummary,
  type TargetValue,
} from '../src/shared/schemas.ts'
import {
  computeDailyStreak,
  computeMistakePriority,
  formatUtcDate,
  isWithinAllowedDateWindow,
  selectRecurringPracticeDeck,
} from '../src/shared/stats.ts'
import type { AuthenticatedUser } from './auth.ts'
import { DatabaseService } from './db.ts'

interface DailyRow {
  local_date: string
  total: number
  first_try: number
  mistakes: number
  revealed: number
}

interface PlaceStatsRow {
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

interface TargetRow {
  target: TargetValue
  total: number
  first_try: number
  mistakes: number
}

interface EventRow {
  place_id: string
  target: TargetValue
  level: 'easy' | 'hard' | 'expert'
  attempts: number
  revealed: number
  first_try: number
  local_date: string
  created_at: number
}

export interface StatsRepoShape {
  readonly recordAnswers: (
    userId: string,
    entries: ReadonlyArray<RecordAnswerInput>,
    nowUtc?: Date,
  ) => Effect.Effect<RecordResultResponse, ValidationError | DatabaseError>
  readonly getSummary: (
    userId: string,
    today?: string,
    nowUtc?: Date,
  ) => Effect.Effect<StatsSummary, DatabaseError>
  readonly getRecurringPracticeDeck: (
    userId: string,
    options: { readonly target: TargetValue; readonly size: number },
    nowUtc?: Date,
  ) => Effect.Effect<ReadonlyArray<string>, DatabaseError>
  readonly resetStats: (userId: string) => Effect.Effect<void, DatabaseError>
  readonly exportUserData: (
    user: AuthenticatedUser,
    today?: string,
    nowUtc?: Date,
  ) => Effect.Effect<AccountExport, DatabaseError>
}

export class StatsRepository extends Context.Service<StatsRepository, StatsRepoShape>()(
  'Meridien/StatsRepository',
) {}

export const StatsRepositoryLive = Layer.effect(
  StatsRepository,
  Effect.gen(function* () {
    const db = yield* DatabaseService

    const insertEventSql = `
      INSERT INTO user_answer_events (
        user_id, place_id, target, level, attempts, revealed, first_try, local_date, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `

    const upsertPlaceSql = `
      INSERT INTO user_place_stats (
        user_id, place_id, target, total_seen, first_try_count, mistake_count,
        reveal_count, wrong_attempts, consecutive_clean, last_missed_at, last_seen_at
      ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (user_id, place_id, target) DO UPDATE SET
        total_seen = total_seen + 1,
        first_try_count = first_try_count + excluded.first_try_count,
        mistake_count = mistake_count + excluded.mistake_count,
        reveal_count = reveal_count + excluded.reveal_count,
        wrong_attempts = wrong_attempts + excluded.wrong_attempts,
        consecutive_clean = CASE
          WHEN excluded.first_try_count = 1 THEN consecutive_clean + 1
          ELSE 0
        END,
        last_missed_at = CASE
          WHEN excluded.mistake_count = 1 THEN excluded.last_missed_at
          ELSE last_missed_at
        END,
        last_seen_at = excluded.last_seen_at
    `

    const activeDatesFor = (userId: string): string[] => {
      const rows = db.raw
        .prepare(
          'SELECT DISTINCT local_date FROM user_answer_events WHERE user_id = ? ORDER BY local_date ASC',
        )
        .all(userId) as unknown as Array<{ local_date: string }>
      return rows.map((row) => row.local_date)
    }

    const recordAnswers: StatsRepoShape['recordAnswers'] = (userId, entries, nowUtc = new Date()) =>
      Effect.gen(function* () {
        for (const entry of entries) {
          if (!isWithinAllowedDateWindow(entry.localDate, nowUtc)) {
            return yield* new ValidationError({
              message: 'La date locale fournie est en dehors de la plage autorisée.',
            })
          }
        }

        const nowMs = nowUtc.getTime()
        const latestLocalDate = entries[entries.length - 1]?.localDate ?? formatUtcDate(nowUtc)

        const recorded = yield* db.transaction(() => {
          const insertEvent = db.raw.prepare(insertEventSql)
          const upsertPlace = db.raw.prepare(upsertPlaceSql)
          for (const entry of entries) {
            const firstTry = !entry.revealed && entry.attempts === 1 ? 1 : 0
            const isMistake = firstTry === 0 ? 1 : 0
            const revealedInt = entry.revealed ? 1 : 0
            const wrongAttempts = entry.revealed ? entry.attempts : Math.max(0, entry.attempts - 1)
            const lastMissedAt = isMistake ? nowMs : null

            insertEvent.run(
              userId,
              entry.placeId,
              entry.target,
              entry.level,
              entry.attempts,
              revealedInt,
              firstTry,
              entry.localDate,
              nowMs,
            )

            upsertPlace.run(
              userId,
              entry.placeId,
              entry.target,
              firstTry,
              isMistake,
              revealedInt,
              wrongAttempts,
              firstTry,
              lastMissedAt,
              nowMs,
            )
          }
          return entries.length
        })

        const streak = yield* Effect.try({
          try: () => computeDailyStreak(activeDatesFor(userId), latestLocalDate),
          catch: () =>
            new DatabaseError({ message: 'Impossible de calculer la série quotidienne.' }),
        })

        return { recorded, streak }
      })

    const getSummary: StatsRepoShape['getSummary'] = (userId, today, nowUtc = new Date()) =>
      Effect.try({
        try: () => {
          const effectiveToday =
            today && isWithinAllowedDateWindow(today, nowUtc) ? today : formatUtcDate(nowUtc)
          const nowMs = nowUtc.getTime()

          const dailyRows = db.raw
            .prepare(
              `SELECT
                 local_date,
                 COUNT(*) AS total,
                 SUM(first_try) AS first_try,
                 SUM(CASE WHEN first_try = 0 THEN 1 ELSE 0 END) AS mistakes,
                 SUM(revealed) AS revealed
               FROM user_answer_events
               WHERE user_id = ?
               GROUP BY local_date
               ORDER BY local_date ASC`,
            )
            .all(userId) as unknown as DailyRow[]

          const dailyHistory: DailyActivity[] = dailyRows.map((row) => ({
            date: row.local_date,
            total: Number(row.total),
            firstTry: Number(row.first_try),
            mistakes: Number(row.mistakes),
            revealed: Number(row.revealed),
          }))

          const totalAnswers = dailyHistory.reduce((acc, row) => acc + row.total, 0)
          const totalFirstTry = dailyHistory.reduce((acc, row) => acc + row.firstTry, 0)
          const totalMistakes = dailyHistory.reduce((acc, row) => acc + row.mistakes, 0)
          const totalRevealed = dailyHistory.reduce((acc, row) => acc + row.revealed, 0)
          const accuracyRate =
            totalAnswers > 0 ? Math.round((totalFirstTry / totalAnswers) * 100) : 0

          const streak = computeDailyStreak(
            dailyHistory.map((row) => row.date),
            effectiveToday,
          )

          const mistakeRows = db.raw
            .prepare(
              `SELECT
                 place_id, target, total_seen, first_try_count, mistake_count,
                 reveal_count, wrong_attempts, consecutive_clean, last_missed_at, last_seen_at
               FROM user_place_stats
               WHERE user_id = ? AND mistake_count > 0`,
            )
            .all(userId) as unknown as PlaceStatsRow[]

          const recurringMistakes: PlaceMistake[] = mistakeRows
            .map((row) => ({
              placeId: row.place_id,
              target: row.target,
              totalSeen: Number(row.total_seen),
              firstTryCount: Number(row.first_try_count),
              mistakeCount: Number(row.mistake_count),
              revealCount: Number(row.reveal_count),
              wrongAttempts: Number(row.wrong_attempts),
              consecutiveClean: Number(row.consecutive_clean),
              lastMissedAt: row.last_missed_at !== null ? Number(row.last_missed_at) : null,
              lastSeenAt: Number(row.last_seen_at),
              priorityScore: computeMistakePriority(
                {
                  totalSeen: Number(row.total_seen),
                  mistakeCount: Number(row.mistake_count),
                  revealCount: Number(row.reveal_count),
                  wrongAttempts: Number(row.wrong_attempts),
                  consecutiveClean: Number(row.consecutive_clean),
                  lastMissedAt: row.last_missed_at !== null ? Number(row.last_missed_at) : null,
                },
                nowMs,
              ),
            }))
            .toSorted((a, b) => {
              if (b.priorityScore !== a.priorityScore) return b.priorityScore - a.priorityScore
              if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount
              return (b.lastMissedAt ?? 0) - (a.lastMissedAt ?? 0)
            })

          const targetRows = db.raw
            .prepare(
              `SELECT
                 target,
                 COUNT(*) AS total,
                 SUM(first_try) AS first_try,
                 SUM(CASE WHEN first_try = 0 THEN 1 ELSE 0 END) AS mistakes
               FROM user_answer_events
               WHERE user_id = ?
               GROUP BY target`,
            )
            .all(userId) as unknown as TargetRow[]

          const targetMap = new Map(targetRows.map((row) => [row.target, row]))
          const breakdownFor = (target: TargetValue) => {
            const row = targetMap.get(target)
            return {
              total: row ? Number(row.total) : 0,
              firstTry: row ? Number(row.first_try) : 0,
              mistakes: row ? Number(row.mistakes) : 0,
              recurringCount: recurringMistakes.filter((item) => item.target === target).length,
            }
          }

          return {
            totalAnswers,
            totalFirstTry,
            totalMistakes,
            totalRevealed,
            accuracyRate,
            streak,
            dailyHistory,
            recurringMistakes,
            byTarget: {
              capital: breakdownFor('capital'),
              country: breakdownFor('country'),
            },
          }
        },
        catch: () => new DatabaseError({ message: 'Impossible de charger les statistiques.' }),
      })

    const getRecurringPracticeDeck: StatsRepoShape['getRecurringPracticeDeck'] = (
      userId,
      options,
      nowUtc = new Date(),
    ) =>
      Effect.gen(function* () {
        const summary = yield* getSummary(userId, undefined, nowUtc)
        return selectRecurringPracticeDeck(summary.recurringMistakes, options)
      })

    const resetStats: StatsRepoShape['resetStats'] = (userId) =>
      db.transaction(() => {
        db.raw.prepare('DELETE FROM user_answer_events WHERE user_id = ?').run(userId)
        db.raw.prepare('DELETE FROM user_place_stats WHERE user_id = ?').run(userId)
      })

    const exportUserData: StatsRepoShape['exportUserData'] = (user, today, nowUtc = new Date()) =>
      Effect.gen(function* () {
        const summary = yield* getSummary(user.id, today, nowUtc)
        const events = yield* Effect.try({
          try: () => {
            const rows = db.raw
              .prepare(
                `SELECT place_id, target, level, attempts, revealed, first_try, local_date, created_at
                 FROM user_answer_events
                 WHERE user_id = ?
                 ORDER BY created_at ASC`,
              )
              .all(user.id) as unknown as EventRow[]
            return rows.map((row) => ({
              placeId: row.place_id,
              target: row.target,
              level: row.level,
              attempts: Number(row.attempts),
              revealed: row.revealed === 1,
              firstTry: row.first_try === 1,
              localDate: row.local_date,
              createdAt: Number(row.created_at),
            }))
          },
          catch: () => new DatabaseError({ message: 'Impossible d’exporter les données.' }),
        })

        return {
          exportedAt: nowUtc.toISOString(),
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
          },
          summary,
          events,
        }
      })

    return StatsRepository.of({
      recordAnswers,
      getSummary,
      getRecurringPracticeDeck,
      resetStats,
      exportUserData,
    })
  }),
)
