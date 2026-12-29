import { readFileSync } from 'node:fs'
import { geoContains, geoDistance } from 'd3-geo'
import { describe, expect, it } from 'vitest'
import { borderNotes } from '../../../data/borders'
import { capitals, cityFor, type Point } from '../../../data/coordinates'
import { directories } from '../../../data/directory'
import { placeById, places } from '../../../data/places'
import { nearbyIds } from '../../../game/hints'
import {
  countryAt,
  frame,
  initialCamera,
  project,
  readWorld,
  rotate,
  visible,
  visibleShapes,
} from './world'

function load(file: string) {
  return readWorld(JSON.parse(readFileSync('src/data/' + file + '.topo.json', 'utf8')))
}
const overview = load('globe')
const detail = load('countries')
const maps = [
  ['le tracé général', overview],
  ['le tracé détaillé', detail],
] as const

describe('atlas', () => {
  it('garde dans le cadre les trois capitales proches de chaque question', () => {
    for (const { id } of places) {
      const points = nearbyIds(id, { unOnly: false }, []).map((near) => capitals[near])
      const camera = frame(capitals[id], points)
      expect(camera.zoom).toBeGreaterThanOrEqual(1)
      for (const point of points) expect(visible(point, camera), id).toBe(true)
    }
    // Une réponse à l’autre bout du monde se voit globe entier.
    expect(frame(capitals.AU, [capitals.BA]).zoom).toBe(1)
  })

  it.each(maps)('vérifie les contours et les repères de toutes les fiches sur %s', (_, world) => {
    expect(new Set(world.map((c) => c.id)).size).toBe(world.length)
    expect(world.filter((c) => c.playable)).toHaveLength(231)
    const [named, translated] = Object.values(directories).map(({ mapNames }) =>
      Object.keys(mapNames).sort(),
    )
    expect(translated).toEqual(named)
    expect(named.filter((id) => !world.some((c) => c.id === id))).toEqual([])
    expect(Object.keys(capitals).sort()).toEqual(places.map((p) => p.id).sort())
    for (const { id, country } of places) {
      const shape = world.find((c) => c.id === id)!
      expect(shape.playable, country).toBe(true)
      expect(shape.area).toBeGreaterThan(0)
      expect(shape.area).toBeLessThan(1)
      const point = capitals[id]
      expect(Math.abs(point[0])).toBeLessThanOrEqual(180)
      expect(Math.abs(point[1])).toBeLessThanOrEqual(90)
      if (!geoContains(shape.shape, point)) {
        // Les côtes généralisées, les atolls et la zone tampon de Nicosie
        // ne coïncident pas toujours exactement avec le point de la ville.
        const km = Math.min(
          ...shape.parts.flatMap((p) =>
            p.coordinates[0].map((v) => geoDistance(v as Point, point) * 6371),
          ),
        )
        expect(km, country).toBeLessThan(5)
      }
      const camera = initialCamera(overview, { id, point }, true)
      const [x, y] = project(camera, 400)(point)!
      expect(x).toBeCloseTo(200)
      expect(y).toBeCloseTo(200)
      expect(
        visibleShapes(world, camera, id).some((c) => c.id === id),
        country,
      ).toBe(true)
    }
  })

  it.each(maps)('suit les tracés contestés annoncés sur %s', (_, world) => {
    const witnesses: [city: string, id: string, point: Point][] = [
      ['Simferopol', 'UA', [34.1, 44.95]],
      ['Donetsk', 'UA', [37.8, 48]],
      ['Kherson', 'UA', [32.61, 46.64]],
      ['Plateau du Golan', 'SY', [35.8, 33]],
      ['Jérusalem-Est', 'PS', [35.234, 31.783]],
      ['Gaza', 'PS', [34.45, 31.5]],
      ['Tel-Aviv', 'IL', [34.8, 32.08]],
      ['Laâyoune', 'EH', [-13.1, 27.1]],
      ['Kyrenia', 'CY', [33.32, 35.3]],
      ['Hargeisa', 'SO', [44.06, 9.56]],
      ['Pristina', 'XK', [21.17, 42.66]],
      ['Taipei', 'TW', [121.5, 25]],
      ['Soukhoumi', 'GE', [41.03, 43]],
      ['Tskhinvali', 'GE', [43.97, 42.23]],
      ['Srinagar', 'IN', [74.8, 34.1]],
      ['Gilgit', 'PK', [74.3, 35.9]],
      ['Abyei', 'SD', [28.43, 9.6]],
      ['Baïkonour', 'KZ', [63.3, 45.95]],
    ]
    for (const [city, id, point] of witnesses)
      expect(
        world.filter((c) => geoContains(c.shape, point)).map((c) => c.id),
        city,
      ).toEqual([id])
    expect(Object.keys(borderNotes).every((id) => placeById[id])).toBe(true)
  })

  it.each(maps)(
    'dessine une nation du Royaume-Uni seulement quand on la cherche sur %s',
    (_, world) => {
      for (const id of ['SCT', 'WLS', 'NIR']) {
        const nation = world.find((c) => c.id === id)!
        expect(nation.within).toBe('GB')
        const focus = { id, point: capitals[id] }
        const camera = initialCamera(world, focus, true)
        const ids = (focused?: string) => visibleShapes(world, camera, focused).map((c) => c.id)
        expect(ids()).not.toContain(id)
        expect(ids('GB')).not.toContain(id)
        expect(ids(id).filter((other) => ['GB', 'SCT', 'WLS', 'NIR'].includes(other))).toEqual([
          'GB',
          id,
        ])
        // Un clic choisit la nation si elle est affichée, sinon le Royaume-Uni.
        const view = { ...camera, center: nation.label! }
        expect(countryAt(world, view, 400, 200, 200, focus)).toBe(id)
        expect(countryAt(world, view, 400, 200, 200)).toBe('GB')
      }
    },
  )

  it('conserve les îles des archipels sur le tracé général', () => {
    for (const { id, playable, area, parts } of detail) {
      if (!playable) continue
      const shape = overview.find((c) => c.id === id)!
      expect(shape.parts.length, id).toBe(parts.length)
      expect(shape.area / area, id).toBeGreaterThan(0.8)
      expect(shape.area / area, id).toBeLessThan(1.05)
    }
  })

  it('cadre le pays entier et ses voisins', () => {
    const zoom = (id: string) => initialCamera(overview, { id, point: capitals[id] }, true)
    const samples = 'BJ CL FR GI GL JP MV MY MZ NIR NR PF RU SCT SX VA VN WLS'
    for (const id of samples.split(' ')) {
      const camera = zoom(id)
      const country = overview.find((c) => c.id === id)!
      for (const part of country.parts)
        if (part.area > country.area * 0.15)
          expect(
            part.coordinates[0].every((point) => visible(point as Point, camera)),
            id,
          ).toBe(true)
      const neighbours = visibleShapes(overview, camera).filter(
        (c) =>
          c.playable &&
          c.id !== id &&
          c.id !== country.within &&
          (c.anchor
            ? visible(c.anchor, camera)
            : c.geometry.coordinates.some((rings) =>
                rings[0].some((point) => visible(point as Point, camera)),
              )),
      )
      expect(neighbours.length, id).toBeGreaterThanOrEqual(2)
    }
    // Un petit pays reste vu de près, malgré les territoires lointains.
    expect(zoom('SG').zoom).toBe(20)
    expect(zoom('FR').zoom).toBeGreaterThan(5)
  })

  it('place les villes admises au bon endroit, y compris les capitales multiples', () => {
    const { ZA, PS } = directories.en.byId
    expect(cityFor(placeById.PT, 'fr', 'Lisboa')).toMatchObject({
      city: 'Lisbonne',
      point: [-9.1498, 38.72509],
    })
    // La ville garde sa place et prend le nom de la langue affichée.
    for (const answer of ['Cape Town', 'Le Cap']) {
      const point = [18.42322, -33.92584]
      expect(cityFor(placeById.ZA, 'fr', answer)).toEqual({ city: 'Le Cap', point })
      expect(cityFor(ZA, 'en', answer)).toEqual({ city: 'Cape Town', point })
    }
    expect(cityFor(placeById.BO, 'fr', 'La Paz').point).not.toEqual(capitals.BO)
    for (const answer of ['Jérusalem-Est', 'Al-Qods', 'East Jerusalem', 'Al-Quds']) {
      expect(cityFor(placeById.PS, 'fr', answer).city).toBe('Jérusalem-Est')
      expect(cityFor(PS, 'en', answer).city).toBe('East Jerusalem')
    }
    expect(cityFor(placeById.LK, 'fr', 'Colombo').point).not.toEqual(capitals.LK)
    expect(cityFor(placeById.SZ, 'fr', 'Lobamba').point).not.toEqual(capitals.SZ)
    expect(cityFor(placeById.GQ, 'fr')).toEqual({
      city: 'Ciudad de la Paz',
      point: [10.82361, 1.5925],
    })
    expect(capitals.BI).toEqual([29.92463, -3.42708])
    expect(capitals.SG).toEqual([103.85007, 1.28967])
  })

  it('projette seulement la face visible et retrouve un pays au clic', () => {
    const world = overview
    const view = initialCamera(world, { id: 'FR', point: capitals.FR })
    expect(countryAt(world, view, 400, 200, 200)).toBe('FR')
    const [x, y] = project(view, 400)(capitals.DE)!
    expect(countryAt(world, view, 400, x, y)).toBe('DE')
    expect(countryAt(world, view, 400, 0, 0)).toBeUndefined()
    expect(visible(capitals.FR, view)).toBe(true)
    expect(visible(capitals.NZ, view)).toBe(false)
    expect(visible(capitals.FR, rotate(view, 0, -Math.PI / 1.8))).toBe(false)
    expect(rotate({ center: [179, 0], zoom: 1 }, -0.1, 0).center[0]).toBeCloseTo(-175.27)
    expect(rotate(view, 0, 2).center[1]).toBe(90)
  })
})
