// Génère les données géographiques embarquées (population, superficie, langues,
// monnaie, gentilé, frontières) depuis World Bank (2025) et mledoze/countries,
// puis leurs textes anglais.
// L’application embarque le résultat et ne contacte aucun service tiers à l’exécution.
import { writeFileSync } from 'node:fs'
import { names as english } from '../src/data/en/places.ts'
import { placeById, places } from '../src/data/places.ts'

// La source tarde sur certains changements et range tout par code.
// Monnaies : ISO 4217, liste du 17 septembre 2026. La Palestine n’a pas de
// monnaie propre, le shekel y est la plus utilisée.
const mainCurrency = { BG: 'EUR', CU: 'CUP', FM: 'USD', PS: 'ILS', SL: 'SLE', ZW: 'ZWG' }
const symbols = { CUP: '$', EUR: '€', ILS: '₪', SLE: 'Le', USD: '$', ZWG: 'ZiG' }

// La fiche abrège la liste après deux langues : les principales passent devant.
const languageLists = {
  AT: ['deu'],
  CH: ['deu', 'fra', 'ita', 'roh'],
  DZ: ['ara', 'ber'],
  IN: ['hin', 'eng'],
}
const firstLanguages = {
  AR: ['spa'],
  BE: ['nld', 'fra'],
  BO: ['spa', 'que'],
  BZ: ['eng'],
  ER: ['tir'],
  GQ: ['spa'],
  IQ: ['ara', 'ckb'],
  KM: ['zdj'],
  LU: ['ltz'],
  NA: ['eng'],
  NO: ['nob'],
  PE: ['spa', 'que'],
  PG: ['tpi'],
  RW: ['kin'],
  TJ: ['tgk'],
  TM: ['tuk'],
  UZ: ['uzb'],
  ZW: ['sna', 'nde'],
}

const langOverrides = {
  zdj: 'comorien',
  pov: 'créole de Guinée-Bissau',
  ber: 'amazighe',
  hgm: 'khoekhoe',
  kwn: 'kwangali',
  bwg: 'chibarwe',
  kck: 'kalanga',
  khi: 'khoïsan',
  ndc: 'ndau',
  toi: 'tonga',
  zib: 'langue des signes zimbabwéenne',
  bjz: 'créole bélizien',
  lao: 'lao',
  smi: 'sami',
  nzs: 'langue des signes néo-zélandaise',
  ckb: 'kurde (sorani)',
  cnr: 'monténégrin',
}

const langOverridesEn = {
  ber: 'Tamazight',
  ckb: 'Kurdish (Sorani)',
  deu: 'German',
  div: 'Dhivehi',
  fas: 'Persian',
  nau: 'Nauruan',
  pov: 'Guinea-Bissau Creole',
  ron: 'Romanian',
  slv: 'Slovenian',
}

const currencyOverrides = {
  KID: { name: 'dollar des Kiribati', symbol: '$' },
  TVD: { name: 'dollar des Tuvalu', symbol: '$' },
  ZWG: { name: 'or du Zimbabwe (ZiG)', symbol: 'ZiG' },
}

const currencyOverridesEn = {
  CUP: 'Cuban peso',
  EUR: 'Euro',
  GEL: 'Georgian lari',
  GMD: 'Gambian dalasi',
  ILS: 'Israeli new shekel',
  MKD: 'Macedonian denar',
  MMK: 'Myanmar kyat',
  SLE: 'Sierra Leonean leone',
  USD: 'US dollar',
  VES: 'Venezuelan bolívar',
  ZWG: 'Zimbabwe Gold (ZiG)',
}

// Noms officiels et gentilés d’après la liste « Pays, territoires et villes du
// monde » du CNIG (2025) quand la source est fautive ou datée.
const officialOverrides = {
  AU: 'Commonwealth d’Australie',
  BD: 'République populaire du Bangladesh',
  BN: 'Brunei Darussalam',
  CI: 'République de Côte d’Ivoire',
  CZ: 'République tchèque',
  DZ: 'République algérienne démocratique et populaire',
  GY: 'République coopérative du Guyana',
  LK: 'République socialiste démocratique de Sri Lanka',
  LY: 'État de Libye',
  MK: 'République de Macédoine du Nord',
  NL: 'Royaume des Pays-Bas',
  NR: 'République de Naoero',
  PW: 'République des Palaos',
  RW: 'République du Rwanda',
  SZ: 'Royaume d’Eswatini',
  TR: 'République de Turquie',
  TZ: 'République unie de Tanzanie',
  US: 'États-Unis d’Amérique',
  WS: 'État indépendant des Samoa',
}

// États dont le nom officiel est aussi le nom courant.
const shortNames = new Set(['AG', 'BA', 'BF', 'GE', 'IE', 'IS', 'MY', 'NP', 'VC'])

const demonymOverrides = {
  AE: 'Émirien, Émirienne',
  AG: 'Antiguayen, Antiguayenne',
  KN: 'Christophien, Christophienne',
  NZ: 'Néo-Zélandais, Néo-Zélandaise',
  SL: 'Sierra-Léonais, Sierra-Léonaise',
  SZ: 'Swazi, Swazie',
  TJ: 'Tadjik, Tadjike',
  UZ: 'Ouzbek, Ouzbèke',
}

// Noms officiels et habitants d’après l’index des noms géographiques du
// gouvernement britannique (juillet 2026) quand la source est datée.
const officialOverridesEn = {
  BN: 'Brunei Darussalam',
  IE: 'Ireland',
  KI: 'Republic of Kiribati',
  MV: 'Republic of Maldives',
  NP: 'Nepal',
  NR: 'Republic of Naoero',
  SM: 'Republic of San Marino',
  TN: 'Republic of Tunisia',
}

const demonymOverridesEn = {
  BW: 'Motswana, Batswana',
  CV: 'Cape Verdean',
  DJ: 'Djiboutian',
  GW: 'Bissau-Guinean',
  IS: 'Icelandic',
  KG: 'Kyrgyz',
  KN: 'Kittitian, Nevisian',
  LS: 'Mosotho, Basotho',
  MV: 'Maldivian',
  SI: 'Slovenian',
  SR: 'Surinamese',
  TJ: 'Tajik',
  TT: 'Trinidadian, Tobagonian',
  UZ: 'Uzbek',
  VA: 'Vatican citizen',
  VC: 'Vincentian',
}

const popOverrides = {
  VA: 882,
}

function capitalize(text) {
  return text ? text[0].toUpperCase() + text.slice(1) : text
}

function withSymbol(name, symbol) {
  const shown = !symbol || name.toLowerCase().includes(symbol.toLowerCase())
  return shown ? name : `${name} (${symbol})`
}

const [wb, ml] = await Promise.all([
  fetch(
    'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&per_page=400&mrv=1',
  ).then((r) => r.json()),
  fetch('https://raw.githubusercontent.com/mledoze/countries/master/dist/countries.json').then(
    (r) => r.json(),
  ),
])

const mlByCca2 = new Map(ml.map((c) => [c.cca2, c]))
const mlByCca3 = new Map(ml.map((c) => [c.cca3, c]))
const wbByIso2 = new Map((wb[1] ?? []).filter((r) => r.value != null).map((r) => [r.country.id, r]))
const wbByIso3 = new Map(
  (wb[1] ?? []).filter((r) => r.value != null).map((r) => [r.countryiso3code, r]),
)

const langFr = new Intl.DisplayNames(['fr'], { type: 'language' })
const currFr = new Intl.DisplayNames(['fr'], { type: 'currency' })

const records = {}
const recordsEn = {}
const languageNames = new Map(ml.flatMap((c) => Object.entries(c.languages ?? {})))

for (const place of places) {
  const m = mlByCca2.get(place.id)
  if (!m) throw new Error(`Pays introuvable dans mledoze: ${place.id}`)

  const popRow = wbByIso2.get(place.id) ?? wbByIso3.get(m.cca3)
  const population = popOverrides[place.id] ?? Math.round(popRow?.value ?? 0)
  if (!population) throw new Error(`Population manquante: ${place.id}`)

  const languageCodes = [
    ...new Set([
      ...(firstLanguages[place.id] ?? []),
      ...(languageLists[place.id] ?? Object.keys(m.languages)),
    ]),
  ]
  const languages = languageCodes.map((code) => {
    const fallback = String(languageNames.get(code))
    if (langOverrides[code]) return capitalize(langOverrides[code])
    try {
      const label = langFr.of(code)
      return capitalize(label && label !== code ? label : fallback)
    } catch {
      return capitalize(fallback)
    }
  })

  const code = mainCurrency[place.id] ?? Object.keys(m.currencies ?? {})[0]
  const info = m.currencies?.[code]
  const symbol = currencyOverrides[code]?.symbol ?? info?.symbol ?? symbols[code]
  const resolved = currFr.of(code)
  const currency = capitalize(
    currencyOverrides[code]?.name ?? (resolved === code ? info.name : resolved),
  )

  const borders = (m.borders ?? [])
    .map((cca3) => mlByCca3.get(cca3)?.cca2)
    .filter((id) => id && placeById[id] && id !== place.id)
    .sort((a, b) => placeById[a].country.localeCompare(placeById[b].country, 'fr'))

  const demM = m.demonyms?.fra?.m ?? ''
  const demF = m.demonyms?.fra?.f ?? ''
  const demonym =
    demonymOverrides[place.id] ??
    (demM && demF && demM !== demF ? `${demM}, ${demF}` : demM || demF)

  const rawOfficial = (
    officialOverrides[place.id] ??
    m.translations?.fra?.official ??
    ''
  ).replaceAll("'", '’')
  const official =
    !shortNames.has(place.id) && rawOfficial.toLowerCase() !== place.country.toLowerCase()
      ? rawOfficial
      : undefined

  records[place.id] = {
    flag: m.flag,
    ...(official ? { official } : {}),
    population,
    area: m.area,
    languages,
    currency: withSymbol(currency, symbol),
    demonym,
    landlocked: Boolean(m.landlocked),
    borders,
  }

  const demonyms = m.demonyms.eng
  const officialEn = (officialOverridesEn[place.id] ?? m.name.official).replaceAll("'", '’')
  recordsEn[place.id] = {
    ...(officialEn !== english[place.id][0] ? { official: officialEn } : {}),
    languages: languageCodes.map(
      (code) => langOverridesEn[code] ?? m.languages[code] ?? languageNames.get(code),
    ),
    currency: withSymbol(currencyOverridesEn[code] ?? info.name, symbol),
    demonym: demonymOverridesEn[place.id] ?? [...new Set([demonyms.m, demonyms.f])].join(', '),
  }
}

const content = `// Données géographiques embarquées : population (Banque mondiale, 2025),
// superficie, langues, monnaie, gentilé et frontières (mledoze/countries).
// Régénérable via \`node scripts/facts.mjs\`.
export interface CountryGeo {
  readonly flag: string
  readonly official?: string
  readonly population: number
  readonly area: number
  readonly languages: readonly string[]
  readonly currency: string
  readonly demonym: string
  readonly landlocked: boolean
  readonly borders: readonly string[]
}

export const countryGeo: Readonly<Record<string, CountryGeo>> = ${JSON.stringify(records, null, 2)}
`

const contentEn = `// Textes anglais des fiches. Les chiffres et les frontières restent dans ../geo.ts.
// Régénérable via \`node scripts/facts.mjs\`.
import type { CountryGeo } from '../geo'

export type GeoTexts = Pick<CountryGeo, 'official' | 'languages' | 'currency' | 'demonym'>

export const geoTexts: Readonly<Record<string, GeoTexts>> = ${JSON.stringify(recordsEn, null, 2)}
`

writeFileSync('src/data/geo.ts', content)
writeFileSync('src/data/en/geo.ts', contentEn)
console.log('Wrote src/data/geo.ts and src/data/en/geo.ts for', places.length, 'countries')
