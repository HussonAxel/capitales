// Géométries partagées entre pays voisins. La source ne sert qu’à la
// génération, le jeu embarque le résultat et ne contacte aucun service tiers.
// Un dossier contenant déjà les fichiers sources peut être passé en argument.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { geoArea, geoContains, geoDistance } from 'd3-geo'
import { topology } from 'topojson-server'
import { feature, mergeArcs, quantize } from 'topojson-client'
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify'
import { capitals } from '../src/data/coordinates.ts'

const base = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/'
const checksums = {
  countries: '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255',
  countries_kor: '0dd7351fd445628d190d40a3f7b756fea21fd058e63e400ad498e4108ea0130c',
  countries_pse: 'ec53197338ffdda19bd238d32e309bee2fefbc8cedda368365a62f92d63d8f18',
  map_units: '57da82be755f4afccd8f3b14251bb2752f5df1395f47d2d86f817470c4a48862',
}

async function read(name) {
  const file = `ne_10m_admin_0_${name}.geojson`
  const source = process.argv[2]
    ? readFileSync(join(process.argv[2], file))
    : Buffer.from(await (await fetch(base + file)).arrayBuffer())
  if (createHash('sha256').update(source).digest('hex') !== checksums[name])
    throw new Error('Version de Natural Earth inattendue pour ' + file)
  return JSON.parse(source)
}

// Le fichier principal dessine le contrôle de fait. La Crimée y est russe, le
// Golan israélien et Chypre coupée en deux. Pour suivre la position de l’ONU,
// ces contours viennent de deux variantes de Natural Earth. Leur surface totale
// est identique, sans trou ni double appartenance.
const replacements = {
  countries_kor: ['UKR', 'RUS', 'CYP', 'SOM', 'KAZ', 'MAR', 'SAH'],
  countries_pse: ['ISR', 'PSX', 'SYR', 'LBN'],
}
// Chypre du Nord, zone tampon, Somaliland et Baïkonour y sont déjà compris.
const absorbed = ['CYN', 'CNM', 'SOL', 'KAB']
const codes = { FRA: 'FR', NOR: 'NO', TWN: 'TW', KOS: 'XK' }

const [countries, units, ...variants] = await Promise.all(
  ['countries', 'map_units', ...Object.keys(replacements)].map(read),
)
Object.values(replacements).forEach((ids, i) => {
  for (const id of ids) {
    const find = ({ features }) => features.find((f) => f.properties.ADM0_A3 === id)
    find(countries).geometry = find(variants[i]).geometry
  }
})
countries.features = countries.features.filter((f) => !absorbed.includes(f.properties.ADM0_A3))

// Les nations du Royaume-Uni qui ont une fiche s’ajoutent à son contour entier.
// Le jeu ne les dessine que lorsqu’elles sont le sujet de la carte.
const nations = { SCT: 'GB', WLS: 'GB', NIR: 'GB' }
const nationCodes = new Map()
for (const f of units.features) {
  if (!Object.hasOwn(nations, f.properties.GU_A3)) continue
  nationCodes.set(f, f.properties.GU_A3)
  countries.features.push(f)
}
if (nationCodes.size !== Object.keys(nations).length) throw new Error('Nations introuvables')

const thresholds = {}
for (const f of countries.features) {
  const p = f.properties
  f.id = nationCodes.get(f) ?? codes[p.ADM0_A3] ?? (p.ISO_A2 !== '-99' ? p.ISO_A2 : p.ADM0_A3)
  const label = [p.LABEL_X, p.LABEL_Y].map((x) => +x.toFixed(3))
  f.properties = {
    ...(geoContains(f, label) ? { label } : {}),
    ...(nationCodes.has(f) ? { within: nations[f.id] } : {}),
  }
  // Ne retirer que les îlots négligeables à l’échelle de leur pays. Les atolls
  // des Maldives restent, pas les milliers de rochers des côtes norvégiennes.
  const g = f.geometry
  if (g.type !== 'MultiPolygon') continue
  const areas = g.coordinates.map((rings) => geoArea({ type: 'Polygon', coordinates: rings }))
  // Une nation garde les mêmes îlots que son pays, traité avant elle.
  const smallest =
    thresholds[nations[f.id]] ?? Math.min(4e-6, 5e-4 * areas.reduce((sum, area) => sum + area))
  thresholds[f.id] = smallest
  g.coordinates = g.coordinates.filter(
    (rings, i) =>
      areas[i] > smallest || (capitals[f.id] && geoDistance(rings[0][0], capitals[f.id]) < 0.025),
  )
}
const source = topology({ countries })
// La base de Guantánamo est louée, son territoire reste cubain.
const shapes = source.objects.countries
const [cuba, leased] = ['CU', 'USG'].map((id) => shapes.geometries.find((g) => g.id === id))
Object.assign(cuba, mergeArcs(source, [cuba, leased]))
shapes.geometries = shapes.geometries.filter((g) => g !== leased)
const weighted = presimplify(source, sphericalTriangleArea)
// Éviter qu’un petit pays ou une île ne se réduise à un point. Conserver
// aussi davantage de détail sur les courtes frontières et les côtes.
for (const shape of weighted.objects.countries.geometries) {
  const capital = capitals[shape.id]
  if (!capital) continue
  for (const index of shape.arcs.flat(Infinity)) {
    const arc = weighted.arcs[index < 0 ? ~index : index]
    for (const p of arc) {
      if (geoDistance(p, capital) < 0.007 && p[2] > 4e-9) p[2] = Infinity
    }
  }
}
for (const arc of weighted.arcs) {
  const keep = Math.min(arc.length, 8)
  const peaks = arc
    .slice()
    .sort((a, b) => b[2] - a[2])
    .slice(0, keep)
  for (const p of peaks) p[2] = Infinity
}
// Deux échelles. La vue détaillée ne se charge que lors d’un zoom rapproché.
for (const [name, threshold] of [
  ['globe', 5e-6],
  ['countries', 1.2e-7],
]) {
  const world = quantize(simplify(weighted, threshold), 1000001)
  const shapes = feature(world, world.objects.countries).features
  for (const id of Object.keys(capitals)) {
    const matches = shapes.filter((f) => f.id === id)
    if (matches.length !== 1 || !(geoArea(matches[0]) > 0 && geoArea(matches[0]) < 1))
      throw new Error('Contour invalide pour ' + id)
  }
  writeFileSync(`src/data/${name}.topo.json`, JSON.stringify(world) + '\n')
}
