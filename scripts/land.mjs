// Grille sphérique de points continentaux. Calcul hors ligne, aucune carte
// distante ni géolocalisation au moment de jouer.
import { readFileSync, writeFileSync } from 'node:fs'
import { geoContains } from 'd3-geo'
import { feature } from 'topojson-client'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const atlas = require('world-atlas/land-110m.json')
const land = feature(atlas, atlas.objects.land)
const rows = 120
const points = []
for (let i = 0; i < rows; i++) {
  const latitude = 90 - ((i + 0.5) * 180) / rows
  const cols = Math.round(rows * 2 * Math.cos((latitude * Math.PI) / 180))
  for (let j = 0; j < cols; j++) {
    const longitude = (j * 360) / cols - 180
    if (geoContains(land, [longitude, latitude])) points.push(i, j)
  }
}
writeFileSync('src/data/land.bin', Uint8Array.from([rows, ...points]))
writeFileSync(
  'public/world-atlas-LICENSE.txt',
  readFileSync(require.resolve('world-atlas/LICENSE')),
)
