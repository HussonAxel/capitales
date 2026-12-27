// Géométries partagées entre pays voisins. La source ne sert qu’à la
// génération, le jeu embarque le résultat et ne contacte aucun service tiers.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { geoArea, geoContains, geoDistance } from 'd3-geo'
import { topology } from 'topojson-server'
import { feature, quantize } from 'topojson-client'
import { presimplify, simplify, sphericalTriangleArea } from 'topojson-simplify'
import { capitals } from '../src/data/coordinates.ts'

const url =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson'
const source = process.argv[2]
  ? readFileSync(process.argv[2])
  : Buffer.from(await (await fetch(url)).arrayBuffer())
if (
  createHash('sha256').update(source).digest('hex') !==
  '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255'
)
  throw new Error('Version de Natural Earth inattendue')
const countries = JSON.parse(source)
for (const f of countries.features) {
  const p = f.properties
  f.id =
    p.ISO_A2 !== '-99' ? p.ISO_A2 : ['FRA', 'NOR'].includes(p.ADM0_A3) ? p.ISO_A2_EH : p.ADM0_A3
  const label = [p.LABEL_X, p.LABEL_Y].map((x) => +x.toFixed(3))
  f.properties = capitals[f.id] && geoContains(f, label) ? { label } : {}
  // Conserver les micro-États, les îles habitées autour des capitales et
  // au moins la plus grande île de chaque archipel.
  const g = f.geometry
  if (g.type !== 'MultiPolygon') continue
  const areas = g.coordinates.map((rings) => geoArea({ type: 'Polygon', coordinates: rings }))
  const largest = Math.max(...areas)
  g.coordinates = g.coordinates.filter(
    (rings, i) =>
      areas[i] === largest ||
      areas[i] > 4e-6 ||
      (capitals[f.id] && geoDistance(rings[0][0], capitals[f.id]) < 0.025),
  )
}
const weighted = presimplify(topology({ countries }), sphericalTriangleArea)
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
