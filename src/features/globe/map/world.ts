import { geoArea, geoContains, geoDistance, geoOrthographic } from 'd3-geo'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import { capitals, type Point } from '../../../data/coordinates'
import { placeById } from '../../../data/places'

// Sur les archipels, un point localise la ville même quand l’île est plus
// petite qu’un pixel. Le même repère sert à la sélection tactile.
const islands = new Set(
  (
    'AG AI AS AW AX BB BL BM BS CK CV CW DM FJ FM FO GD GG GU IM JE KI KM KN KY LC MF MH MP MS ' +
    'MU MV NR NU PF PM PW SB SC SH ST SX TC TO TT TV VC VG VI VU WF WS'
  ).split(' '),
)

export type Camera = { center: Point; zoom: number }
export type Locator = { id: string; point: Point }
// Une ville signalée par l’aide : numérotée comme dans les indices, ou une croix
// pour une réponse fausse.
export type Mark = { point: Point; number?: number }

// `within` : pays dont la nation fait partie, comme l’Écosse au Royaume-Uni.
type Shapes = GeometryCollection<{ label?: Point; within?: string }>

export function readWorld(data: Topology<{ countries: Shapes }>) {
  const countries = feature(data, data.objects.countries).features.map((shape) => {
    const id = String(shape.id)
    const area = geoArea(shape)
    const { label, within } = shape.properties
    const g = shape.geometry
    if (g.type !== 'Polygon' && g.type !== 'MultiPolygon')
      throw new Error('Contour de pays invalide')
    // Un polygone peut être très loin du reste du pays. Écarter séparément
    // les îles et territoires hors champ avant la projection détaillée.
    const parts = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map((coordinates) => {
      const first = coordinates[0][0] as Point
      let radius = 0
      for (const point of coordinates[0])
        radius = Math.max(radius, geoDistance(first, point as Point))
      return { first, radius, coordinates, area: geoArea({ type: 'Polygon', coordinates }) }
    })
    return {
      id,
      area,
      shape,
      // Les territoires sans fiche dans le jeu sont dessinés, mais pas à deviner.
      playable: Object.hasOwn(placeById, id),
      within,
      anchor: islands.has(id) ? capitals[id] : undefined,
      parts,
      label: label && geoContains(shape, label) ? label : undefined,
    }
  })
  return countries.sort((a, b) => b.area - a.area)
}

export type World = ReturnType<typeof readWorld>
type Part = World[number]['parts'][number]
export const maxZoom = 32
export const globeRadius = 0.45

export function initialCamera(world: World, focus?: Locator, expanded = false): Camera {
  if (!focus) return { center: [12, 20], zoom: 1 }
  return { center: focus.point, zoom: expanded ? fit(world, focus) : 1 }
}

// Garde les villes données dans le cadre, sans perdre de vue la région.
export function frame(center: Point, points: Point[]): Camera {
  const reach = Math.max(...points.map((point) => geoDistance(center, point)))
  const angle = Math.min(1.35 * reach, Math.PI / 2)
  return { center, zoom: Math.min(12, 1 / Math.sin(angle)) }
}

// Montrer le pays entier autour du repère, avec au moins deux voisins pour
// situer une île ou un micro-État. Les territoires lointains, comme la Guyane,
// l’Alaska ou le Svalbard, n’élargissent pas la vue.
function fit(world: World, { id, point }: Locator) {
  const span = ({ coordinates }: Part) => {
    let near = Math.PI
    let far = 0
    for (const vertex of coordinates[0]) {
      const distance = geoDistance(vertex as Point, point)
      near = Math.min(near, distance)
      far = Math.max(far, distance)
    }
    return { near, far }
  }
  const country = world.find((c) => c.id === id)!
  const extent = country.parts.flatMap((part) => {
    const share = part.area / country.area
    const { near, far } = span(part)
    return share > 0.01 && near < (share > 0.15 ? 0.45 : 0.17) ? [far] : []
  })
  // Une marge laisse voir un morceau de côte, ou le nom d’une île voisine.
  // Les terres trop lointaines pour entrer dans la vue ne sont pas mesurées.
  const widest = 1.2
  const neighbours = world
    .filter((c) => c.playable && c !== country && !c.within && c.id !== country.within)
    .map((c) => {
      if (c.anchor) return 1.4 * geoDistance(c.anchor, point)
      const close = c.parts.filter((p) => geoDistance(p.first, point) - p.radius < widest / 1.6)
      return 1.6 * Math.min(...close.map((part) => span(part).near))
    })
    .sort((a, b) => a - b)
  const angle = Math.max(1.12 * Math.max(...extent), neighbours[1])
  return Math.min(20, 1 / Math.sin(Math.min(angle, widest)))
}

// Une nation n’apparaît que si elle est le sujet de la carte. Le reste du temps,
// son pays reste d’un seul tenant.
export function visibleShapes(world: World, camera: Camera, focus?: string) {
  const viewAngle = Math.asin(1 / camera.zoom)
  return world.flatMap((country) => {
    if (country.within && country.id !== focus) return []
    const coordinates = country.parts
      .filter(
        ({ first, radius }) =>
          radius >= Math.PI / 2 || geoDistance(first, camera.center) <= radius + viewAngle + 0.001,
      )
      .map((part) => part.coordinates)
    return coordinates.length
      ? [{ ...country, geometry: { type: 'MultiPolygon' as const, coordinates } }]
      : []
  })
}

export function project(camera: Camera, size: number) {
  const {
    center: [lon, lat],
    zoom,
  } = camera
  return geoOrthographic()
    .rotate([-lon, -lat])
    .translate([size / 2, size / 2])
    .scale(size * globeRadius * zoom)
    .precision(0.45)
    .clipAngle((Math.asin(1 / zoom) * 180) / Math.PI + 0.001)
}

export function countryAt(
  world: World,
  camera: Camera,
  size: number,
  x: number,
  y: number,
  focus?: Locator,
) {
  if (Math.hypot(x - size / 2, y - size / 2) > size * globeRadius) return
  const projection = project(camera, size)
  if (focus && visible(focus.point, camera)) {
    const [px, py] = projection(focus.point)!
    if (Math.hypot(x - px, y - py) < 8) return focus.id
  }
  const point = projection.invert!([x, y])
  if (!point) return
  const inside = (c: World[number]) => c.playable && geoContains(c.shape, point)
  const selected = world.find((c) => c.id === focus?.id)
  if (selected?.within && inside(selected)) return selected.id
  const country = world.find((c) => !c.within && inside(c))
  if (country) return country.id
  let nearest: string | undefined
  let distance = 7
  for (const { id, anchor } of world) {
    if (!anchor || !visible(anchor, camera)) continue
    const [px, py] = projection(anchor)!
    const d = Math.hypot(x - px, y - py)
    if (d < distance) {
      nearest = id
      distance = d
    }
  }
  return nearest
}

export function visible(point: Point, camera: Camera) {
  return geoDistance(camera.center, point) <= Math.asin(1 / camera.zoom)
}

export function rotate({ center: [lon, lat], zoom }: Camera, dx: number, dy: number): Camera {
  const scale = 180 / (Math.PI * zoom)
  const horizontal = scale / Math.max(0.25, Math.cos((lat * Math.PI) / 180))
  return {
    center: [
      ((((lon - dx * horizontal + 180) % 360) + 360) % 360) - 180,
      Math.max(-90, Math.min(90, lat + dy * scale)),
    ],
    zoom,
  }
}
