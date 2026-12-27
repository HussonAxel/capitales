import { readFileSync } from 'node:fs'
import { geoContains, geoDistance } from 'd3-geo'
import { describe, expect, it } from 'vitest'
import { capitals, cityFor, type Point } from '../data/coordinates'
import { placeById, places } from '../data/places'
import {
  countryAt,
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

describe('atlas', () => {
  it.each(['globe', 'countries'])(
    'vérifie les contours et les repères des 195 pays sur %s',
    (file) => {
      const world = load(file)
      expect(new Set(world.map((c) => c.id)).size).toBe(world.length)
      expect(Object.keys(capitals).sort()).toEqual(places.map((p) => p.id).sort())
      for (const { id, country } of places) {
        const shape = world.find((c) => c.id === id)!
        expect(shape.name).toBe(country)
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
        const camera = initialCamera(world, { id, point }, true)
        const [x, y] = project(camera, 400)(point)!
        expect(x).toBeCloseTo(200)
        expect(y).toBeCloseTo(200)
        expect(
          visibleShapes(world, camera).some((c) => c.id === id),
          country,
        ).toBe(true)
      }
    },
  )

  it('place les villes admises au bon endroit, y compris les capitales multiples', () => {
    expect(cityFor(placeById.PT, 'Lisboa')).toMatchObject({
      city: 'Lisbonne',
      point: [-9.1498, 38.72509],
    })
    expect(cityFor(placeById.ZA, 'Cape Town')).toMatchObject({
      city: 'Le Cap',
      point: [18.42322, -33.92584],
    })
    expect(cityFor(placeById.BO, 'La Paz').point).not.toEqual(capitals.BO)
    expect(cityFor(placeById.PS, 'Al-Qods').city).toBe('Jérusalem-Est')
    expect(cityFor(placeById.LK, 'Colombo').point).not.toEqual(capitals.LK)
    expect(cityFor(placeById.SZ, 'Lobamba').point).not.toEqual(capitals.SZ)
    expect(cityFor(placeById.GQ)).toEqual({ city: 'Ciudad de la Paz', point: [10.82361, 1.5925] })
    expect(capitals.BI).toEqual([29.92463, -3.42708])
    expect(capitals.SG).toEqual([103.85007, 1.28967])
  })

  it('projette seulement la face visible et retrouve un pays au clic', () => {
    const world = load('globe')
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
