import type { Point, Rect } from './movement'
import type { Format } from './progress'
import { BARN, FIELD, HOUSE, LAKE, LOTS, PIER, POST, ROADS, TREES, WORLD, type InteractiveId, type PlaceId } from './world'

type Ctx = CanvasRenderingContext2D

export interface Palette {
  bg: string
  surface: string
  elevated: string
  line: string
  strong: string
  fg: string
  muted: string
  subtle: string
  accent: string
  accentSoft: string
  grid: string
  mono: string
}

/** Same tokens the site uses, so the map follows the light and dark themes. */
export function readPalette(): Palette {
  const css = getComputedStyle(document.documentElement)
  const v = (name: string) => css.getPropertyValue(name).trim()
  return {
    bg: v('--c-bg'),
    surface: v('--c-surface'),
    elevated: v('--c-elevated'),
    line: v('--c-border'),
    strong: v('--c-border-strong'),
    fg: v('--c-fg'),
    muted: v('--c-muted'),
    subtle: v('--c-subtle'),
    accent: v('--c-accent'),
    accentSoft: v('--c-accent-soft'),
    grid: v('--c-grid'),
    mono: v('--font-mono') || 'monospace',
  }
}

export interface MapLabels {
  places: Record<PlaceId, string>
  lots: Record<(typeof LOTS)[number]['id'], string>
  home: string
  soon: string
  stopped: string
}

export type Facing = 'down' | 'up' | 'left' | 'right'

export interface Scene {
  /** Seconds since the game started; frozen at 0 with reduced motion. */
  time: number
  player: Point
  facing: Facing
  /** Walk cycle in radians, or null when standing still. */
  stride: number | null
  raining: boolean
  /** Distance the tractor has covered; stops growing while it rains. */
  tractor: number
  nearby: InteractiveId | null
  visited: readonly PlaceId[]
  /** Last fished file, with its age in seconds. */
  fish: { format: Format; age: number } | null
}

function box(ctx: Ctx, r: Rect, radius: number, fill: string, stroke: string) {
  ctx.beginPath()
  ctx.roundRect(r.x, r.y, r.w, r.h, radius)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.strokeStyle = stroke
  ctx.stroke()
}

function line(ctx: Ctx, points: [number, number][], stroke: string) {
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.strokeStyle = stroke
  ctx.stroke()
}

function text(ctx: Ctx, c: Palette, value: string, x: number, y: number, color: string, size = 12, weight = 500) {
  ctx.font = `${weight} ${size}px ${c.mono}`
  ctx.textAlign = 'center'
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}

function drawGround(ctx: Ctx, c: Palette) {
  ctx.fillStyle = c.bg
  ctx.fillRect(0, 0, WORLD.w, WORLD.h)
  ctx.beginPath()
  for (let x = 0; x <= WORLD.w; x += 60) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, WORLD.h)
  }
  for (let y = 0; y <= WORLD.h; y += 60) {
    ctx.moveTo(0, y)
    ctx.lineTo(WORLD.w, y)
  }
  ctx.strokeStyle = c.grid
  ctx.stroke()

  ctx.save()
  ctx.lineCap = 'round'
  const roads = (width: number, color: string) => {
    ctx.lineWidth = width
    for (const [a, b] of ROADS) line(ctx, [[a.x, a.y], [b.x, b.y]], color)
  }
  roads(42, c.line)
  roads(39, c.elevated)
  ctx.setLineDash([8, 14])
  roads(1.5, c.strong)
  ctx.restore()
}

/** Marker at an interactive spot. Green is reserved for things you can use. */
function drawMarker(ctx: Ctx, c: Palette, x: number, y: number, active: boolean, done: boolean, time: number) {
  const pulse = active ? 4 + Math.sin(time * 5) * 2 : 0
  ctx.beginPath()
  ctx.ellipse(x, y, 20 + pulse, 9 + pulse / 2, 0, 0, Math.PI * 2)
  ctx.fillStyle = c.accentSoft
  ctx.fill()
  ctx.strokeStyle = c.accent
  ctx.stroke()
  if (done) {
    ctx.lineWidth = 2.5
    line(ctx, [[x - 5, y], [x - 1, y + 4], [x + 6, y - 4]], c.accent)
    ctx.lineWidth = 1.5
  }
}

/** Front view of a building with a pitched roof over its footprint. */
function drawBuilding(ctx: Ctx, c: Palette, r: Rect, door: string) {
  const eave = r.y + r.h * 0.46
  box(ctx, { x: r.x + 8, y: eave, w: r.w - 16, h: r.y + r.h - eave }, 2, c.surface, c.subtle)
  ctx.beginPath()
  ctx.moveTo(r.x, eave)
  ctx.lineTo(r.x + 26, r.y)
  ctx.lineTo(r.x + r.w - 26, r.y)
  ctx.lineTo(r.x + r.w, eave)
  ctx.closePath()
  ctx.fillStyle = c.elevated
  ctx.fill()
  ctx.strokeStyle = c.subtle
  ctx.stroke()
  const mid = r.x + r.w / 2
  box(ctx, { x: mid - 13, y: r.y + r.h - 36, w: 26, h: 36 }, 2, c.elevated, door)
  for (const x of [r.x + 22, r.x + r.w - 42]) box(ctx, { x, y: eave + 14, w: 20, h: 16 }, 2, c.bg, c.subtle)
}

function drawFarm(ctx: Ctx, c: Palette, s: Scene, labels: MapLabels) {
  drawBuilding(ctx, c, BARN, c.accent)
  line(ctx, [[117, 128], [143, 164]], c.accent)
  line(ctx, [[143, 128], [117, 164]], c.accent)
  text(ctx, c, labels.places.farm, 130, 44, c.fg, 13, 600)

  box(ctx, FIELD, 8, c.surface, c.strong)
  const rows = 5
  const gap = FIELD.h / rows
  for (let row = 0; row < rows; row++) {
    const y = FIELD.y + gap * (row + 0.5)
    for (let x = FIELD.x + 18; x < FIELD.x + FIELD.w - 8; x += 20) {
      line(ctx, [[x, y + 6], [x, y - 4]], c.subtle)
      line(ctx, [[x - 5, y - 5], [x, y], [x + 5, y - 5]], c.subtle)
    }
  }

  // The tractor sweeps the rows back and forth.
  const span = FIELD.w - 70
  const total = span * rows
  const lap = s.tractor % (total * 2)
  const along = lap < total ? lap : total * 2 - lap
  const row = Math.min(rows - 1, Math.floor(along / span))
  const inRow = along - row * span
  const reversed = (row % 2 === 1) !== lap >= total
  const tx = FIELD.x + 35 + (row % 2 ? span - inRow : inRow)
  const ty = FIELD.y + gap * (row + 0.5)
  ctx.save()
  ctx.translate(tx, ty)
  if (reversed) ctx.scale(-1, 1)
  box(ctx, { x: -18, y: -8, w: 34, h: 13 }, 3, c.elevated, c.fg)
  box(ctx, { x: -16, y: -20, w: 16, h: 13 }, 2, c.bg, c.fg)
  for (const [x, radius] of [[-10, 9], [12, 6]]) {
    ctx.beginPath()
    ctx.arc(x, 11 - radius, radius, 0, Math.PI * 2)
    ctx.fillStyle = c.bg
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
  if (s.raining) text(ctx, c, labels.stopped, Math.max(FIELD.x + 70, Math.min(tx, FIELD.x + FIELD.w - 70)), ty - 28, c.fg, 11, 600)

  // Weather lever
  box(ctx, { x: 368, y: 262, w: 24, h: 9 }, 3, c.elevated, c.accent)
  const tilt = s.raining ? 10 : -10
  ctx.lineWidth = 2.5
  line(ctx, [[380, 264], [380 + tilt, 246]], c.accent)
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(380 + tilt, 245, 4, 0, Math.PI * 2)
  ctx.fillStyle = c.accent
  ctx.fill()
}

/** Drone and rain, above everything else on the farm. */
function drawFarmSky(ctx: Ctx, c: Palette, s: Scene) {
  const dx = FIELD.x + FIELD.w / 2 + Math.cos(s.time * 0.6) * 105
  const dy = FIELD.y + 74 + Math.sin(s.time * 1.2) * 45
  ctx.beginPath()
  ctx.ellipse(dx, dy + 34, 12, 4, 0, 0, Math.PI * 2)
  ctx.fillStyle = c.grid
  ctx.fill()
  line(ctx, [[dx - 14, dy - 7], [dx + 14, dy + 7]], c.fg)
  line(ctx, [[dx + 14, dy - 7], [dx - 14, dy + 7]], c.fg)
  box(ctx, { x: dx - 6, y: dy - 5, w: 12, h: 10 }, 3, c.bg, c.fg)
  for (const [x, y] of [[-14, -7], [14, -7], [-14, 7], [14, 7]]) {
    ctx.beginPath()
    ctx.ellipse(dx + x, dy + y, 7, 3, 0, 0, Math.PI * 2)
    ctx.strokeStyle = c.muted
    ctx.stroke()
  }

  if (!s.raining) return
  ctx.beginPath()
  for (let i = 0; i < 90; i++) {
    const x = 30 + ((i * 97) % 510)
    const y = 20 + ((i * 61 + s.time * 420) % 270)
    ctx.moveTo(x, y)
    ctx.lineTo(x - 4, y + 13)
  }
  ctx.strokeStyle = c.muted
  ctx.stroke()
}

function drawLake(ctx: Ctx, c: Palette, s: Scene, labels: MapLabels) {
  ctx.beginPath()
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = c.elevated
  ctx.fill()
  ctx.strokeStyle = c.subtle
  ctx.stroke()
  for (let i = 0; i < 9; i++) {
    const x = LAKE.x - 100 + ((i * 53) % 150) + Math.sin(s.time * 0.9 + i) * 5
    const y = LAKE.y - 76 + i * 19
    ctx.beginPath()
    ctx.moveTo(x - 14, y)
    ctx.quadraticCurveTo(x - 7, y - 5, x, y)
    ctx.quadraticCurveTo(x + 7, y + 5, x + 14, y)
    ctx.strokeStyle = c.strong
    ctx.stroke()
  }

  box(ctx, PIER, 2, c.surface, c.subtle)
  for (let x = PIER.x + 14; x < PIER.x + PIER.w; x += 14) line(ctx, [[x, PIER.y], [x, PIER.y + PIER.h]], c.strong)

  // Sign
  ctx.lineWidth = 2
  line(ctx, [[408, 680], [408, 652]], c.subtle)
  ctx.lineWidth = 1.5
  box(ctx, { x: 376, y: 636, w: 64, h: 24 }, 4, c.surface, c.accent)
  text(ctx, c, labels.places.lake, 408, 652, c.fg, 12, 600)

  if (s.nearby === 'fishing' || s.fish) {
    const bob = s.fish ? 0 : Math.sin(s.time * 3) * 2
    line(ctx, [[288, 582], [250, 562], [236, 596 + bob]], c.muted)
    ctx.beginPath()
    ctx.arc(236, 599 + bob, 4, 0, Math.PI * 2)
    ctx.fillStyle = c.accent
    ctx.fill()
  }
}

function drawCatch(ctx: Ctx, c: Palette, s: Scene) {
  if (!s.fish) return
  const t = Math.min(1, s.fish.age / 0.7)
  const x = 236 + (s.player.x - 236) * t
  const y = 596 + (s.player.y - 74 - 596) * t - Math.sin(t * Math.PI) * 50
  const label = `.${s.fish.format}`
  const w = label.length * 8 + 22
  ctx.beginPath()
  ctx.moveTo(x + w / 2 - 4, y)
  ctx.lineTo(x + w / 2 + 12, y - 9)
  ctx.lineTo(x + w / 2 + 12, y + 9)
  ctx.closePath()
  ctx.fillStyle = c.accent
  ctx.fill()
  box(ctx, { x: x - w / 2, y: y - 12, w, h: 24 }, 12, c.surface, c.accent)
  text(ctx, c, label, x, y + 4, c.fg, 12, 600)
}

function drawPost(ctx: Ctx, c: Palette, s: Scene, labels: MapLabels) {
  drawBuilding(ctx, c, POST, c.accent)
  text(ctx, c, labels.places.post, 270, 864, c.fg, 13, 600)
  box(ctx, { x: 252, y: 896, w: 36, h: 22 }, 2, c.surface, c.fg)
  line(ctx, [[252, 896], [270, 909], [288, 896]], c.fg)

  // Mailbox lights up when the character is close
  const lit = s.nearby === 'post'
  ctx.lineWidth = 2
  line(ctx, [[378, 990], [378, 966]], c.subtle)
  ctx.lineWidth = 1.5
  box(ctx, { x: 364, y: 946, w: 28, h: 20 }, 6, lit ? c.accent : c.surface, c.accent)
  line(ctx, [[392, 954], [398, 954], [398, 942]], c.accent)
}

function drawTree(ctx: Ctx, c: Palette, { x, y }: Point) {
  ctx.lineWidth = 3
  line(ctx, [[x, y], [x, y - 18]], c.subtle)
  ctx.lineWidth = 1.5
  for (const [dx, dy, r] of [[-9, -26, 11], [9, -26, 11], [0, -37, 13]]) {
    ctx.beginPath()
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2)
    ctx.fillStyle = c.elevated
    ctx.fill()
    ctx.strokeStyle = c.strong
    ctx.stroke()
  }
}

const SKIN = '#c98f68'
const HAIR = '#2e1e17'
const SHIRT = '#17171a'
const STRIPE = '#f2c94c'
const PANTS = '#4b4b55'

/** Dark wavy hair, moustache and the black tee with yellow stripes from the profile photo. */
function drawPlayer(ctx: Ctx, c: Palette, s: Scene) {
  const swing = s.stride === null ? 0 : Math.sin(s.stride)
  const side = s.facing === 'left' || s.facing === 'right'
  const front = s.facing === 'down'
  ctx.save()
  ctx.translate(s.player.x, s.player.y)
  ctx.beginPath()
  ctx.ellipse(0, 2, 14, 5, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgb(0 0 0 / 0.3)'
  ctx.fill()

  ctx.translate(0, -Math.abs(swing) * 1.5)
  if (s.facing === 'left') ctx.scale(-1, 1)
  const part = (x: number, y: number, w: number, h: number, r: number, fill: string) =>
    box(ctx, { x, y, w, h }, r, fill, c.muted)
  ctx.lineWidth = 1

  const step = swing * 4
  if (side) {
    part(-4 - step, -14, 7, 15, 2, PANTS)
    part(-3 + step, -14, 7, 15, 2, PANTS)
  } else {
    part(-8, -14, 7, 15 - Math.max(0, step), 2, PANTS)
    part(1, -14, 7, 15 - Math.max(0, -step), 2, PANTS)
    part(-14, -30 - step / 2, 5, 16, 2.5, SKIN)
    part(9, -30 + step / 2, 5, 16, 2.5, SKIN)
  }
  part(side ? -7 : -10, -34, side ? 14 : 20, 22, 5, SHIRT)
  if (front) {
    ctx.fillStyle = STRIPE
    for (const y of [-28, -25, -22]) ctx.fillRect(-4, y, 8, 1.8)
  }
  if (side) part(-3 + step, -29, 5, 15, 2.5, SKIN)

  // Head
  ctx.beginPath()
  ctx.arc(0, -43, 11, 0, Math.PI * 2)
  ctx.fillStyle = s.facing === 'up' ? HAIR : SKIN
  ctx.fill()
  ctx.strokeStyle = c.muted
  ctx.stroke()
  ctx.fillStyle = HAIR
  const curls: [number, number, number][] = side
    ? [[-8, -46, 5], [-6, -52, 5.5], [1, -55, 5.5], [7, -52, 4.5]]
    : [[-9, -48, 4.5], [-5, -53, 5.5], [2, -55, 5.5], [8, -50, 5]]
  for (const [x, y, r] of curls) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  if (front) {
    ctx.fillRect(-5, -44, 2, 3)
    ctx.fillRect(3, -44, 2, 3)
    ctx.fillRect(-4, -38.5, 8, 1.8)
  } else if (side) {
    ctx.fillRect(5, -44, 2, 3)
    ctx.fillRect(4, -38.5, 6, 1.8)
  }
  ctx.restore()
}

export function drawScene(ctx: Ctx, c: Palette, s: Scene, labels: MapLabels) {
  ctx.lineWidth = 1.5
  ctx.lineJoin = 'round'
  drawGround(ctx, c)

  const marker = (id: InteractiveId, x: number, y: number) =>
    drawMarker(ctx, c, x, y, s.nearby === id, s.visited.some((v) => v === id), s.time)
  marker('farm', 130, 184)
  marker('rain', 380, 286)
  marker('lake', 408, 690)
  marker('post', 270, 1004)

  drawFarm(ctx, c, s, labels)
  drawLake(ctx, c, s, labels)
  marker('fishing', 296, 600)
  drawPost(ctx, c, s, labels)

  drawBuilding(ctx, c, HOUSE, c.subtle)
  text(ctx, c, labels.home, 840, 474, c.muted, 13, 600)

  for (const lot of LOTS) {
    ctx.setLineDash([6, 6])
    box(ctx, lot, 10, c.surface, c.strong)
    ctx.setLineDash([])
    const x = lot.x + lot.w / 2
    const y = lot.y + lot.h / 2
    text(ctx, c, labels.lots[lot.id], x, y - 2, c.muted, 13, 600)
    text(ctx, c, labels.soon, x, y + 17, c.subtle, 11)
  }

  for (const tree of TREES) if (tree.y <= s.player.y) drawTree(ctx, c, tree)
  drawPlayer(ctx, c, s)
  ctx.lineWidth = 1.5
  for (const tree of TREES) if (tree.y > s.player.y) drawTree(ctx, c, tree)
  drawFarmSky(ctx, c, s)
  drawCatch(ctx, c, s)
}
