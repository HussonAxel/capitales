import { useMemo } from 'react'
import { capitals } from '../../data/coordinates'
import { currentHelp, currentId, isFinished, nearbyHint, type Game } from '../../game/quiz'
import { frame, type Camera, type Mark } from '../globe/map/world'

export interface HintMap {
  marks?: Mark[]
  view?: Camera
}

// Une seule valeur vide : le globe ne se recentre pas quand il n’y a rien à montrer.
const nothing: HintMap = {}

// Ce que le globe montre de l’aide : la ville proposée à tort pendant le retour
// d’erreur, puis les capitales proches numérotées comme dans les indices.
export function useHintMap(game: Game, wrong: boolean): HintMap {
  return useMemo(() => {
    if (game.phase !== 'typing' || isFinished(game)) return nothing
    const here = capitals[currentId(game)]
    const misses = currentHelp(game).misses.map((id) => ({ point: capitals[id] }))
    const nearby = nearbyHint(game).map((id, i) => ({ point: capitals[id], number: i + 1 }))
    const marks = [...nearby, ...misses]
    if (!marks.length) return nothing
    const missed = misses.at(-1)
    if (wrong && missed) return { marks, view: frame(missed.point, [here]) }
    if (!nearby.length) return { marks }
    return {
      marks,
      view: frame(
        here,
        nearby.map(({ point }) => point),
      ),
    }
  }, [game, wrong])
}
