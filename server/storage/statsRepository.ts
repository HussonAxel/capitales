import { Context, Effect, Layer } from 'effect'
import {
  DatabaseError,
  ValidationError,
  type AccountExport,
  type RecordAnswerInput,
  type RecordResultResponse,
  type StatsSummary,
  type TargetValue,
} from '../../src/shared/schemas.ts'
import {
  computeDailyStreak,
  formatUtcDate,
  isWithinAllowedDateWindow,
  selectRecurringPracticeDeck,
} from '../../src/shared/stats.ts'
import type { AuthenticatedUser } from '../auth.ts'
import { DatabaseService } from './db.ts'
import * as queries from './statsQueries.ts'
import {
  byPriority,
  toDailyActivity,
  toEvent,
  toPlaceMistake,
  toTargetBreakdown,
  type DailyRow,
  type EventRow,
  type PlaceStatsRow,
  type TargetRow,
} from './statsRows.ts'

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

    // Toutes les lectures portent sur un seul compte, celui de la session.
    const rowsOf = <Row>(sql: string, userId: string) =>
      db.raw.prepare(sql).all(userId) as unknown as Row[]

    const recordAnswers: StatsRepoShape['recordAnswers'] = (userId, entries, nowUtc = new Date()) =>
      Effect.gen(function* () {
        if (!entries.every((entry) => isWithinAllowedDateWindow(entry.localDate, nowUtc))) {
          return yield* new ValidationError({
            message: 'La date locale fournie est en dehors de la plage autorisée.',
          })
        }
        const nowMs = nowUtc.getTime()
        const today = entries.at(-1)?.localDate ?? formatUtcDate(nowUtc)

        yield* db.transaction(() => {
          const insertEvent = db.raw.prepare(queries.insertEvent)
          const upsertPlace = db.raw.prepare(queries.upsertPlace)
          for (const { placeId, target, level, attempts, revealed, localDate } of entries) {
            const firstTry = Number(!revealed && attempts === 1)
            const missed = 1 - firstTry
            const wrong = revealed ? attempts : Math.max(0, attempts - 1)
            insertEvent.run(
              userId,
              placeId,
              target,
              level,
              attempts,
              Number(revealed),
              firstTry,
              localDate,
              nowMs,
            )
            upsertPlace.run(
              userId,
              placeId,
              target,
              firstTry,
              missed,
              Number(revealed),
              wrong,
              firstTry,
              missed ? nowMs : null,
              nowMs,
            )
          }
        })

        const streak = yield* Effect.try({
          try: () => {
            const days = rowsOf<{ local_date: string }>(queries.activeDates, userId)
            return computeDailyStreak(
              days.map((day) => day.local_date),
              today,
            )
          },
          catch: () =>
            new DatabaseError({ message: 'Impossible de calculer la série quotidienne.' }),
        })
        return { recorded: entries.length, streak }
      })

    function summarize(userId: string, today: string, nowMs: number): StatsSummary {
      const dailyHistory = rowsOf<DailyRow>(queries.dailyActivity, userId).map(toDailyActivity)
      const recurringMistakes = rowsOf<PlaceStatsRow>(queries.mistakes, userId)
        .map((row) => toPlaceMistake(row, nowMs))
        .toSorted(byPriority)
      const targets = rowsOf<TargetRow>(queries.byTarget, userId)

      const sum = (key: 'total' | 'firstTry' | 'mistakes' | 'revealed') =>
        dailyHistory.reduce((total, day) => total + day[key], 0)
      const breakdown = (target: TargetValue) =>
        toTargetBreakdown(
          targets.find((row) => row.target === target),
          recurringMistakes.filter((item) => item.target === target).length,
        )
      const totalAnswers = sum('total')
      const totalFirstTry = sum('firstTry')

      return {
        totalAnswers,
        totalFirstTry,
        totalMistakes: sum('mistakes'),
        totalRevealed: sum('revealed'),
        accuracyRate: totalAnswers ? Math.round((totalFirstTry / totalAnswers) * 100) : 0,
        streak: computeDailyStreak(
          dailyHistory.map((day) => day.date),
          today,
        ),
        dailyHistory,
        recurringMistakes,
        byTarget: { capital: breakdown('capital'), country: breakdown('country') },
      }
    }

    const getSummary: StatsRepoShape['getSummary'] = (userId, today, nowUtc = new Date()) =>
      Effect.try({
        try: () => {
          const known = today && isWithinAllowedDateWindow(today, nowUtc)
          return summarize(userId, known ? today : formatUtcDate(nowUtc), nowUtc.getTime())
        },
        catch: () => new DatabaseError({ message: 'Impossible de charger les statistiques.' }),
      })

    const getRecurringPracticeDeck: StatsRepoShape['getRecurringPracticeDeck'] = (
      userId,
      options,
      nowUtc,
    ) =>
      getSummary(userId, undefined, nowUtc).pipe(
        Effect.map((summary) => selectRecurringPracticeDeck(summary.recurringMistakes, options)),
      )

    const resetStats: StatsRepoShape['resetStats'] = (userId) =>
      db.transaction(() => {
        db.raw.prepare(queries.deleteEvents).run(userId)
        db.raw.prepare(queries.deletePlaces).run(userId)
      })

    const exportUserData: StatsRepoShape['exportUserData'] = (user, today, nowUtc = new Date()) =>
      Effect.gen(function* () {
        const summary = yield* getSummary(user.id, today, nowUtc)
        const events = yield* Effect.try({
          try: () => rowsOf<EventRow>(queries.events, user.id).map(toEvent),
          catch: () => new DatabaseError({ message: 'Impossible d’exporter les données.' }),
        })
        return {
          exportedAt: nowUtc.toISOString(),
          user: { id: user.id, name: user.name, email: user.email },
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
