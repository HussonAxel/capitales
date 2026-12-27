import { Schema } from 'effect'
import { placeById, places } from '../data/places.ts'
import { isValidCalendarDate } from './stats.ts'

export const TargetSchema = Schema.Literals(['capital', 'country'])
export type TargetValue = typeof TargetSchema.Type

export const LevelSchema = Schema.Literals(['easy', 'hard', 'expert'])
export type LevelValue = typeof LevelSchema.Type

export const PlaceIdSchema = Schema.String.check(
  Schema.makeFilter((id) => Object.hasOwn(placeById, id), {
    title: 'PlaceId',
    description: 'Code d’une fiche de Capitule',
  }),
)

export const LocalDateSchema = Schema.String.check(
  Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/),
  Schema.makeFilter(isValidCalendarDate, {
    title: 'LocalDate',
    description: 'Date calendaire réelle au format AAAA-MM-JJ',
  }),
)

export const RecordAnswerInputSchema = Schema.Struct({
  placeId: PlaceIdSchema,
  target: TargetSchema,
  level: LevelSchema,
  attempts: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0), Schema.isLessThanOrEqualTo(50)),
  revealed: Schema.Boolean,
  localDate: LocalDateSchema,
}).check(
  Schema.makeFilter((entry) => entry.revealed || entry.attempts >= 1, {
    title: 'ValidAttemptCount',
    description: 'Une réponse validée compte au moins 1 essai',
  }),
)

export type RecordAnswerInput = typeof RecordAnswerInputSchema.Type

export const RecordBatchInputSchema = Schema.Struct({
  entries: Schema.Array(RecordAnswerInputSchema).check(
    Schema.isMinLength(1),
    Schema.isMaxLength(places.length),
  ),
})

export type RecordBatchInput = typeof RecordBatchInputSchema.Type

export const DailyActivitySchema = Schema.Struct({
  date: LocalDateSchema,
  total: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  firstTry: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  mistakes: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  revealed: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
})

export type DailyActivity = typeof DailyActivitySchema.Type

export const DailyStreakSchema = Schema.Struct({
  current: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  longest: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  activeToday: Schema.Boolean,
  lastActiveDate: Schema.NullOr(LocalDateSchema),
  totalActiveDays: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
})

export type DailyStreak = typeof DailyStreakSchema.Type

export const PlaceMistakeSchema = Schema.Struct({
  placeId: PlaceIdSchema,
  target: TargetSchema,
  totalSeen: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  firstTryCount: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  mistakeCount: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  revealCount: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  wrongAttempts: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  consecutiveClean: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  lastMissedAt: Schema.NullOr(Schema.Number),
  lastSeenAt: Schema.Number,
  priorityScore: Schema.Number,
})

export type PlaceMistake = typeof PlaceMistakeSchema.Type

export const TargetBreakdownSchema = Schema.Struct({
  total: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  firstTry: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  mistakes: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  recurringCount: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
})

export const StatsSummarySchema = Schema.Struct({
  totalAnswers: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  totalFirstTry: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  totalMistakes: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  totalRevealed: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  accuracyRate: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0), Schema.isLessThanOrEqualTo(100)),
  streak: DailyStreakSchema,
  dailyHistory: Schema.Array(DailyActivitySchema),
  recurringMistakes: Schema.Array(PlaceMistakeSchema),
  byTarget: Schema.Struct({
    capital: TargetBreakdownSchema,
    country: TargetBreakdownSchema,
  }),
})

export type StatsSummary = typeof StatsSummarySchema.Type

export const PracticeDeckResponseSchema = Schema.Struct({
  target: TargetSchema,
  placeIds: Schema.Array(PlaceIdSchema),
})

export type PracticeDeckResponse = typeof PracticeDeckResponseSchema.Type

export const RecordResultResponseSchema = Schema.Struct({
  recorded: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  streak: DailyStreakSchema,
})

export type RecordResultResponse = typeof RecordResultResponseSchema.Type

export const AccountExportSchema = Schema.Struct({
  exportedAt: Schema.String,
  user: Schema.Struct({
    id: Schema.String,
    name: Schema.String,
    email: Schema.String,
  }),
  summary: StatsSummarySchema,
  events: Schema.Array(
    Schema.Struct({
      placeId: PlaceIdSchema,
      target: TargetSchema,
      level: LevelSchema,
      attempts: Schema.Int,
      revealed: Schema.Boolean,
      firstTry: Schema.Boolean,
      localDate: LocalDateSchema,
      createdAt: Schema.Number,
    }),
  ),
})

export type AccountExport = typeof AccountExportSchema.Type

export class UnauthorizedError extends Schema.TaggedError<UnauthorizedError>()(
  'UnauthorizedError',
  {
    message: Schema.String,
  },
) {}

export class ForbiddenError extends Schema.TaggedError<ForbiddenError>()('ForbiddenError', {
  message: Schema.String,
}) {}

export class ValidationError extends Schema.TaggedError<ValidationError>()('ValidationError', {
  message: Schema.String,
}) {}

export class RateLimitedError extends Schema.TaggedError<RateLimitedError>()('RateLimitedError', {
  message: Schema.String,
  retryAfterSeconds: Schema.Int,
}) {}

export class DatabaseError extends Schema.TaggedError<DatabaseError>()('DatabaseError', {
  message: Schema.String,
}) {}

export class ApiUnavailableError extends Schema.TaggedError<ApiUnavailableError>()(
  'ApiUnavailableError',
  {
    message: Schema.String,
  },
) {}
