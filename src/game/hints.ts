import { geoDistance } from 'd3-geo'
import { capitals } from '../data/coordinates'
import { idsIn, type Zone } from '../data/places'
import { initialLetter } from './answers'

// L’aide du mode facile. Elle est calculée à partir des villes et des noms du
// jeu : aucun texte n’est à écrire ni à sourcer.
export interface Help {
  // Indices affichés : 1, les capitales proches ; 2, la première lettre.
  hints: number
  // Ceux que le joueur a demandés. Les autres viennent de ses erreurs.
  asked: number
  // Fiches proposées à tort, écartées de la liste.
  misses: string[]
}

export const maxHints = 2
export const maxMistakes = 3
// Réponses données avant de reposer une question révélée.
export const recallGap = 3

export const noHelp: Help = { hints: 0, asked: 0, misses: [] }

// Les capitales les plus proches, toutes zones confondues : la géographie ne
// s’arrête pas au continent choisi.
export function nearbyIds(id: string, { unOnly }: Pick<Zone, 'unOnly'>, excluded: string[]) {
  return idsIn({ region: 'world', unOnly })
    .filter((other) => other !== id && !excluded.includes(other))
    .map((other) => ({ other, distance: geoDistance(capitals[id], capitals[other]) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map(({ other }) => other)
}

export function letterHint(name: string) {
  return { letter: initialLetter(name), count: name.match(/\p{L}/gu)?.length ?? 0 }
}
