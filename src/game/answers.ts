import type { Place } from '../data/places'

export type Target = 'capital' | 'country'

export function promptFor(target: Target, place: Place) {
  return target === 'capital' ? place.country : place.capital
}

function variants(target: Target, place: Place) {
  return [place[target], ...(target === 'capital' ? place.capitalAliases : place.countryAliases)]
}

export function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/[\s\p{Pd}.'‘’ʼ\u0060]/gu, '')
}

export function acceptedName(target: Target, place: Place, answer: string) {
  const key = normalize(answer)
  return variants(target, place).find((value) => normalize(value) === key)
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

export function indexAnswers(pool: Place[], target: Target) {
  return pool.map((place) => ({ id: place.id, names: variants(target, place).map(indexName) }))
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
  for (const { id, names } of index) {
    // Une réponse exacte doit toujours être sélectionnable en premier, y compris
    // pour les variantes courtes comme « Congo ».
    const name =
      names.find((name) => name.key === key) ?? names.find((name) => name.key.includes(key))
    if (!name) continue
    const position = name.key.indexOf(key)
    const start = name.offsets[position] ?? 0
    const end = key ? name.offsets[position + key.length - 1] + 1 : 0
    rows.push({
      id,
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
