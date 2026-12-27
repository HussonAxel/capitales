import type { GeoContext } from 'd3-geo'
import type { Point } from '../../../data/coordinates'
import {
  globeRadius,
  project,
  visible,
  type Camera,
  type Locator,
  type visibleShapes,
} from './world'

const cell = 4

// Relève quel pays occupe chaque maille de l’écran pendant que son contour est
// tracé, sans le projeter une seconde fois.
export function survey(ctx: CanvasRenderingContext2D, size: number) {
  const width = Math.ceil(size / cell)
  const cells = new Uint16Array(width * width)
  const crossings: number[][] = Array.from({ length: width }, () => [])
  const index = (value: number) => Math.max(0, Math.min(width, Math.round(value / cell)))
  let startX = 0
  let startY = 0
  let lastX = 0
  let lastY = 0
  function edge(x: number, y: number) {
    const end = index(Math.max(lastY, y))
    for (let row = index(Math.min(lastY, y)); row < end; row++)
      crossings[row].push(lastX + (((row + 0.5) * cell - lastY) * (x - lastX)) / (y - lastY))
    lastX = x
    lastY = y
  }
  const context: GeoContext = {
    beginPath: () => ctx.beginPath(),
    moveTo(x, y) {
      ctx.moveTo(x, y)
      startX = lastX = x
      startY = lastY = y
    },
    lineTo(x, y) {
      ctx.lineTo(x, y)
      edge(x, y)
    },
    closePath() {
      ctx.closePath()
      edge(startX, startY)
    },
    arc() {},
  }
  // Attribue à un pays les mailles du contour qui vient d’être tracé.
  function claim(country: number) {
    crossings.forEach((row, y) => {
      row.sort((a, b) => a - b)
      for (let i = 1; i < row.length; i += 2)
        cells.fill(country, y * width + index(row[i - 1]), y * width + index(row[i]))
      row.length = 0
    })
  }
  return { cells, width, context, claim }
}

// Place les noms des voisins, des plus grands aux plus petits. Un nom peut
// déborder sur la mer, pas sur un autre pays. Quand le centre d’un pays est
// hors cadre, son nom se pose sur la partie visible. `spots` garde les places
// choisies, pour que les noms suivent le globe sans sauter. Un territoire sans
// fiche s’écrit dans un ton plus discret que les pays à deviner.
export function drawLabels(
  ctx: CanvasRenderingContext2D,
  shapes: ReturnType<typeof visibleShapes>,
  camera: Camera,
  focus: Locator,
  size: number,
  { cells, width }: ReturnType<typeof survey>,
  spots: Map<string, Point>,
  names: Record<string, string>,
) {
  const projection = project(camera, size)
  const mid = size / 2
  const radius = size * globeRadius
  const fontSize = Math.max(10, Math.min(13, size / 40))
  const boxes: { x: number; y: number; half: number }[] = []
  const pin = visible(focus.point, camera) && projection(focus.point)
  if (pin) boxes.push({ x: pin[0], y: pin[1], half: 15 })
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `610 ${fontSize}px "DM Sans Variable",sans-serif`
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.7
  ctx.strokeStyle = '#e3eeffb0'
  const spaceFor = (x: number, y: number, half: number, reach = 0.94) =>
    Math.hypot(Math.abs(x - mid) + half, Math.abs(y - mid) + fontSize) <= radius * reach &&
    !boxes.some((b) => Math.abs(x - b.x) < b.half + half + 10 && Math.abs(y - b.y) < fontSize + 9)

  shapes.forEach(({ id, playable, label, area }, i) => {
    const name = names[id]
    if (!name || id === focus.id) return
    const half = ctx.measureText(name).width / 2
    if (Math.sqrt(area) * radius * camera.zoom < half * 1.35) return
    const country = i + 1
    const previous = spots.get(id)
    // Un nom sorti du cadre revient bien à l’intérieur, sinon il sauterait à
    // chaque image le long du bord.
    const reach = previous ? 0.8 : 0.94
    // Le nom tient ici s’il reste surtout sur son pays et évite les autres.
    function fits([x, y]: Point, own = 0.5, other = 0.08, within = reach) {
      if (!spaceFor(x, y, half, within)) return false
      let mine = 0
      let theirs = 0
      const from = Math.floor((x - half) / cell)
      const to = Math.floor((x + half) / cell)
      for (const dy of [-cell, 0, cell]) {
        const row = Math.floor((y + dy) / cell) * width
        for (let column = from; column <= to; column++) {
          const found = cells[row + column]
          if (found === country) mine++
          else if (found) theirs++
        }
      }
      const total = 3 * (to - from + 1)
      return mine >= own * total && theirs <= other * total
    }
    const onScreen = (point?: Point) =>
      point && visible(point, camera) ? (projection(point) as Point) : undefined
    const kept = onScreen(previous)
    const center = onScreen(label)
    let spot = kept && fits(kept, 0, 0.5, 0.94) ? kept : center && fits(center) ? center : undefined
    if (!spot) {
      const land: Point[] = []
      cells.forEach((found, n) => {
        if (found === country)
          land.push([((n % width) + 0.5) * cell, (Math.floor(n / width) + 0.5) * cell])
      })
      const middle = (axis: 0 | 1) => land.reduce((sum, p) => sum + p[axis], 0) / land.length
      const [x, y] = center ?? [middle(0), middle(1)]
      const nearest = (allowed: (point: Point) => boolean, reach = Infinity) => {
        let found: Point | undefined
        for (const point of land) {
          const distance = Math.hypot(point[0] - x, point[1] - y)
          if (distance < reach && allowed(point)) {
            reach = distance
            found = point
          }
        }
        return found
      }
      // Le nom d’un petit pays déborde forcément : ne pas l’éloigner du centre.
      spot = nearest(fits) ?? (center && nearest((point) => fits(point, 0, 0.45), 12))
    }
    if (!spot) return
    spots.set(id, projection.invert!(spot) as Point)
    const [x, y] = spot
    boxes.push({ x, y, half })
    ctx.fillStyle = playable ? '#102879' : '#4562b4'
    ctx.strokeText(name, x, y)
    ctx.fillText(name, x, y)
  })

  if (camera.zoom < 1.6) return
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#19388a'
  for (const { id, playable, anchor, area } of shapes) {
    if (!playable || id === focus.id || !anchor || !visible(anchor, camera)) continue
    const name = names[id]
    const half = ctx.measureText(name).width / 2
    if (Math.sqrt(area) * radius * camera.zoom >= half * 1.35) continue
    const [x, y] = projection(anchor)!
    const baseline = y + fontSize + 3
    if (!spaceFor(x, baseline, half) || !spaceFor(x, y, 3)) continue
    ctx.beginPath()
    ctx.arc(x, y, 2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fill()
    ctx.strokeText(name, x, baseline)
    ctx.fillText(name, x, baseline)
    boxes.push({ x, y: baseline, half }, { x, y, half: 3 })
  }
}
