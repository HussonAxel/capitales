import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { Effect } from 'effect'
import { api } from './game/api'
import { authClient, type AccountUser } from './game/auth'
import type { Game } from './game/quiz'
import { restore, save } from './game/storage'
import type { DailyStreak, RecordAnswerInput, StatsSummary } from './shared/schemas'
import { formatLocalDate } from './shared/stats'

interface Session {
  game: Game
  setGame: Dispatch<SetStateAction<Game>>
  persistent: boolean
  user: AccountUser | null
  authReady: boolean
  backendAvailable: boolean
  stats: StatsSummary | null
  streak: DailyStreak | null
  refreshStats: () => Promise<StatsSummary | null>
  refreshAccount: () => Promise<void>
  syncAnswer: (entry: RecordAnswerInput) => void
  syncBatch: (entries: ReadonlyArray<RecordAnswerInput>) => Promise<boolean>
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [game, setGame] = useState(restore)
  const [persistent, setPersistent] = useState(true)
  const [user, setUser] = useState<AccountUser | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [backendAvailable, setBackendAvailable] = useState(false)
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [streak, setStreak] = useState<DailyStreak | null>(null)

  useEffect(() => {
    setPersistent(save(game))
  }, [game])

  const refreshStats = useCallback(async (): Promise<StatsSummary | null> => {
    const result = await Effect.runPromise(
      api.fetchStats(formatLocalDate()).pipe(Effect.catch(() => Effect.succeed(null))),
    )
    if (result) {
      setStats(result)
      setStreak(result.streak)
    }
    return result
  }, [])

  const refreshAccount = useCallback(async () => {
    const healthy = await Effect.runPromise(api.checkHealth())
    setBackendAvailable(healthy)
    if (!healthy) {
      setUser(null)
      setStats(null)
      setStreak(null)
      setAuthReady(true)
      return
    }
    try {
      const session = await authClient.getSession()
      const current = session?.data?.user
      if (current?.id) {
        setUser({ id: current.id, name: current.name, email: current.email })
        await refreshStats()
      } else {
        setUser(null)
        setStats(null)
        setStreak(null)
      }
    } catch {
      setUser(null)
      setStats(null)
      setStreak(null)
    } finally {
      setAuthReady(true)
    }
  }, [refreshStats])

  useEffect(() => {
    void refreshAccount()
  }, [refreshAccount])

  const syncAnswer = useCallback(
    (entry: RecordAnswerInput) => {
      if (!user) return
      void Effect.runPromise(
        api.recordAnswer(entry).pipe(
          Effect.tap((res) =>
            Effect.sync(() => {
              setStreak(res.streak)
            }),
          ),
          Effect.catch(() => Effect.void),
        ),
      )
    },
    [user],
  )

  const syncBatch = useCallback(
    async (entries: ReadonlyArray<RecordAnswerInput>): Promise<boolean> => {
      if (entries.length === 0) return true
      const result = await Effect.runPromise(
        api.recordBatch(entries).pipe(Effect.catch(() => Effect.succeed(null))),
      )
      if (!result) return false
      setStreak(result.streak)
      await refreshStats()
      return true
    },
    [refreshStats],
  )

  return (
    <SessionContext.Provider
      value={{
        game,
        setGame,
        persistent,
        user,
        authReady,
        backendAvailable,
        stats,
        streak,
        refreshStats,
        refreshAccount,
        syncAnswer,
        syncBatch,
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('Session introuvable')
  return session
}
