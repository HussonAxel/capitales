import { chmodSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { Context, Effect, Layer } from 'effect'
import { DatabaseError } from '../../src/shared/schemas.ts'
import { AppConfig } from '../config.ts'

export interface DatabaseHandle {
  readonly raw: DatabaseSync
  readonly initAppSchema: () => Effect.Effect<void, DatabaseError>
  readonly transaction: <A>(fn: () => A) => Effect.Effect<A, DatabaseError>
}

export class DatabaseService extends Context.Service<DatabaseService, DatabaseHandle>()(
  'Meridien/DatabaseService',
) {}

const APP_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS user_answer_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  place_id TEXT NOT NULL,
  target TEXT NOT NULL CHECK (target IN ('capital', 'country')),
  level TEXT NOT NULL CHECK (level IN ('easy', 'hard', 'expert')),
  attempts INTEGER NOT NULL CHECK (attempts >= 0 AND attempts <= 50),
  revealed INTEGER NOT NULL CHECK (revealed IN (0, 1)),
  first_try INTEGER NOT NULL CHECK (first_try IN (0, 1)),
  local_date TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_answer_events_user_date
  ON user_answer_events (user_id, local_date);

CREATE INDEX IF NOT EXISTS idx_user_answer_events_user_place
  ON user_answer_events (user_id, target, place_id, created_at);

CREATE TABLE IF NOT EXISTS user_place_stats (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  place_id TEXT NOT NULL,
  target TEXT NOT NULL CHECK (target IN ('capital', 'country')),
  total_seen INTEGER NOT NULL DEFAULT 0,
  first_try_count INTEGER NOT NULL DEFAULT 0,
  mistake_count INTEGER NOT NULL DEFAULT 0,
  reveal_count INTEGER NOT NULL DEFAULT 0,
  wrong_attempts INTEGER NOT NULL DEFAULT 0,
  consecutive_clean INTEGER NOT NULL DEFAULT 0,
  last_missed_at INTEGER,
  last_seen_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, place_id, target)
);

CREATE INDEX IF NOT EXISTS idx_user_place_stats_user_mistakes
  ON user_place_stats (user_id, mistake_count DESC, last_missed_at DESC);
`

export const DatabaseServiceLive = Layer.effect(
  DatabaseService,
  Effect.gen(function* () {
    const config = yield* AppConfig
    const raw = yield* Effect.acquireRelease(
      Effect.try({
        try: () => {
          const isMemory = config.dbPath === ':memory:'
          if (!isMemory) {
            const resolved = path.resolve(config.dbPath)
            mkdirSync(path.dirname(resolved), { recursive: true, mode: 0o700 })
          }
          const db = new DatabaseSync(config.dbPath)
          db.exec('PRAGMA foreign_keys = ON;')
          db.exec('PRAGMA busy_timeout = 5000;')
          db.exec('PRAGMA temp_store = MEMORY;')
          if (!isMemory) {
            db.exec('PRAGMA journal_mode = WAL;')
            db.exec('PRAGMA synchronous = NORMAL;')
            try {
              chmodSync(path.resolve(config.dbPath), 0o600)
            } catch {
              // Certains systèmes de fichiers ne supportent pas chmod.
            }
          }
          return db
        },
        catch: () => new DatabaseError({ message: 'Impossible d’ouvrir la base locale.' }),
      }),
      (db) =>
        Effect.sync(() => {
          try {
            db.close()
          } catch {
            // Déjà fermée.
          }
        }),
    )

    const initAppSchema = () =>
      Effect.try({
        try: () => {
          raw.exec(APP_SCHEMA_SQL)
        },
        catch: () => new DatabaseError({ message: 'Échec de l’initialisation du schéma.' }),
      })

    const transaction = <A>(fn: () => A) =>
      Effect.try({
        try: () => {
          raw.exec('BEGIN IMMEDIATE')
          try {
            const result = fn()
            raw.exec('COMMIT')
            return result
          } catch (inner) {
            raw.exec('ROLLBACK')
            throw inner
          }
        },
        catch: () => new DatabaseError({ message: 'Erreur lors de la sauvegarde en base.' }),
      })

    return DatabaseService.of({ raw, initAppSchema, transaction })
  }),
)
