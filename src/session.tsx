import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from 'react'
import type { Game } from './game/quiz'
import { restore, save } from './game/storage'

interface Session {
  game: Game
  setGame: Dispatch<SetStateAction<Game>>
  persistent: boolean
}

const SessionContext = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [game, setGame] = useState(restore)
  const [persistent, setPersistent] = useState(true)
  useEffect(() => {
    setPersistent(save(game))
  }, [game])
  return (
    <SessionContext.Provider value={{ game, setGame, persistent }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('Session introuvable')
  return session
}
