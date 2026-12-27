import { directories } from '../data/directory'
import type { Place } from '../data/places'

export type Target = 'capital' | 'country'

export function promptFor(target: Target, place: Place) {
  return target === 'capital' ? place.country : place.capital
}

function aliasesFor(target: Target, place: Place) {
  return target === 'capital' ? place.capitalAliases : place.countryAliases
}

export function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/[\s\p{Pd}.,'‘’ʼ\u0060]/gu, '')
}

// Les noms admis pour une fiche. La langue de la partie passe en premier, mais
// un nom correct dans l’autre langue reste une bonne réponse.
export function namesFor(target: Target, place: Place) {
  const everywhere = Object.values(directories).map(({ byId }) => byId[place.id])
  return [place, ...everywhere].flatMap((p) => [p[target], ...aliasesFor(target, p)])
}

export function acceptedName(target: Target, place: Place, answer: string) {
  const key = normalize(answer)
  return namesFor(target, place).find((value) => normalize(value) === key)
}

// Conserve la position originale des lettres quand une apostrophe, un tiret ou
// une ligature change la longueur de la chaîne normalisée.
function indexName(text: string) {
  const offsets: number[] = []
  let key = ''
  for (let i = 0; i < text.length; i++) {
    const letter = normalize(text[i])
    key += letter
    for (let j = 0; j < letter.length; j++) offsets.push(i)
  }
  return { text, offsets, key }
}

// Seules les variantes de la langue affichée écartent la suggestion en cours.
// En français, « dominica » doit continuer de proposer la République dominicaine.
export function indexAnswers(pool: Place[], target: Target) {
  const aliases = new Map<string, string>()
  const names = pool.map((place) => {
    for (const alias of aliasesFor(target, place)) aliases.set(normalize(alias), place.id)
    return { id: place.id, ...indexName(place[target]) }
  })
  return { names, aliases }
}

export interface Match {
  id: string
  before: string
  hit: string
  after: string
}

const collator = new Intl.Collator('fr', { sensitivity: 'base' })

export function search(index: ReturnType<typeof indexAnswers>, query: string): Match[] {
  const key = normalize(query)
  const rows: Match[] = []
  for (const name of index.names) {
    const position = name.key.indexOf(key)
    if (position === -1) continue
    const start = name.offsets[position] ?? 0
    const end = key ? name.offsets[position + key.length - 1] + 1 : 0
    rows.push({
      id: name.id,
      before: name.text.slice(0, start),
      hit: name.text.slice(start, end),
      after: name.text.slice(end),
    })
  }
  const rank = ({ before, after }: Match) => (before ? 2 : after ? 1 : 0)
  return rows.sort((a, b) => rank(a) - rank(b) || collator.compare(matchText(a), matchText(b)))
}

export function matchText(match: Match) {
  return match.before + match.hit + match.after
}

// Lettre de regroupement dans l’index alphabétique (accents et ponctuation retirés).
export function initialLetter(text: string) {
  return normalize(text)[0]?.toUpperCase() ?? ''
}

export interface LetterAnchor {
  letter: string
  index: number
  // Premier élément disponible (non placé) pour cette lettre, ou -1 si tous sont placés.
  availableIndex: number
}

// Repères alphabétiques sur la liste complète, dans son ordre de tri.
export function indexLetters(matches: readonly Match[], used: ReadonlySet<string>): LetterAnchor[] {
  const anchors: LetterAnchor[] = []
  let current: LetterAnchor | undefined
  for (let i = 0; i < matches.length; i++) {
    const letter = initialLetter(matchText(matches[i]))
    if (!letter) continue
    if (!current || current.letter !== letter) {
      current = { letter, index: i, availableIndex: -1 }
      anchors.push(current)
    }
    if (current.availableIndex === -1 && !used.has(matches[i].id)) {
      current.availableIndex = i
    }
  }
  return anchors
}

// Une fiche peut être saisie dans les deux langues. On indexe ses variantes
// une seule fois pour reconnaître une réponse déjà placée à chaque frappe.
function owners(target: Target) {
  const ids = new Map<string, Set<string>>()
  for (const { places } of Object.values(directories)) {
    for (const place of places) {
      for (const label of [place[target], ...aliasesFor(target, place)]) {
        const key = normalize(label)
        ids.set(key, (ids.get(key) ?? new Set()).add(place.id))
      }
    }
  }
  return ids
}

const byName = { capital: owners('capital'), country: owners('country') }

export function answerIds(target: Target, answer: string) {
  return [...(byName[target].get(normalize(answer)) ?? [])]
}
