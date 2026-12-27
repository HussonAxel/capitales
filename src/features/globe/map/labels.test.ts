import { readFileSync } from 'node:fs'
import { geoPath } from 'd3-geo'
import { expect, it } from 'vitest'
import { capitals, type Point } from '../../../data/coordinates'
import { directories } from '../../../data/directory'
import { languages, type Language } from '../../../i18n/language'
import { drawLabels, survey } from './labels'
import { initialCamera, project, readWorld, rotate, visibleShapes, type Camera } from './world'

const world = readWorld(JSON.parse(readFileSync('src/data/globe.topo.json', 'utf8')))
const size = 476

// Dessine une vue sans navigateur et relève la place de chaque nom.
function read(
  id: string,
  language: Language = 'fr',
  camera?: Camera,
  spots = new Map<string, Point>(),
) {
  const names = new Map<string, Point>()
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get: (_, key) =>
      key === 'measureText'
        ? (text: string) => ({ width: text.length * 6.3 })
        : (text: string, x: number, y: number) => key === 'fillText' && names.set(text, [x, y]),
    set: () => true,
  })
  const focus = { id, point: capitals[id] }
  const view = camera ?? initialCamera(world, focus, true)
  const shapes = visibleShapes(world, view, id)
  const land = survey(ctx, size)
  const path = geoPath(project(view, size), land.context)
  shapes.forEach((country, i) => {
    path(country.geometry)
    land.claim(i + 1)
  })
  drawLabels(ctx, shapes, view, focus, size, land, spots, directories[language].mapNames)
  return names
}

it('nomme des voisins autour de chaque pays, sans donner celui à trouver', () => {
  for (const language of languages)
    for (const { id, country } of directories[language].places) {
      const names = read(id, language)
      expect(names.size, country).toBeGreaterThan(0)
      expect(names.has(country), country).toBe(false)
    }
  expect([...read('MX').keys()]).toContain('États-Unis')
  expect([...read('IL').keys()]).toContain('Palestine')
  expect([...read('CH').keys()].sort()).toEqual(['Allemagne', 'Autriche', 'France', 'Italie'])
  expect([...read('CH', 'en').keys()].sort()).toEqual(['Austria', 'France', 'Germany', 'Italy'])
})

it('laisse les noms accrochés à leur pays pendant une rotation', () => {
  const spots = new Map<string, Point>()
  let camera = initialCamera(world, { id: 'FR', point: capitals.FR }, true)
  read('FR', 'fr', camera, spots)
  const before = new Map(spots)
  for (let i = 0; i < 12; i++) {
    camera = rotate(camera, 0.004, 0.002)
    read('FR', 'fr', camera, spots)
  }
  for (const id of ['DE', 'ES', 'GB'])
    for (const axis of [0, 1]) expect(spots.get(id)![axis]).toBeCloseTo(before.get(id)![axis])
})
