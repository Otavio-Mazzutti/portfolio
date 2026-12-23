export interface Point {
  x: number
  y: number
}
export interface Size {
  w: number
  h: number
}
export type Rect = Point & Size

/** Collision circle at the character's feet, in world units. */
export const PLAYER_RADIUS = 12
/** Walking speed, in world units per second. */
export const SPEED = 250
/** Longest simulated step, so a background tab never causes a jump through walls. */
const MAX_STEP = 0.05

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

function hits(p: Point, rect: Rect) {
  const dx = p.x - clamp(p.x, rect.x, rect.x + rect.w)
  const dy = p.y - clamp(p.y, rect.y, rect.y + rect.h)
  return dx * dx + dy * dy < PLAYER_RADIUS * PLAYER_RADIUS
}

/** Moves one axis at a time, so walking diagonally into a wall slides along it. */
export function move(pos: Point, input: Point, dt: number, solids: Rect[], bounds: Size): Point {
  const distance = SPEED * Math.min(dt, MAX_STEP)
  const scale = Math.max(1, Math.hypot(input.x, input.y))
  const next = { ...pos }

  const x = clamp(pos.x + (input.x / scale) * distance, PLAYER_RADIUS, bounds.w - PLAYER_RADIUS)
  if (!solids.some((s) => hits({ x, y: next.y }, s))) next.x = x

  const y = clamp(pos.y + (input.y / scale) * distance, PLAYER_RADIUS, bounds.h - PLAYER_RADIUS)
  if (!solids.some((s) => hits({ x: next.x, y }, s))) next.y = y

  return next
}

export function nearest<T extends Point>(pos: Point, items: readonly T[], radius: number): T | null {
  let best: T | null = null
  let bestDistance = radius
  for (const item of items) {
    const distance = Math.hypot(item.x - pos.x, item.y - pos.y)
    if (distance <= bestDistance) {
      best = item
      bestDistance = distance
    }
  }
  return best
}

/** Top-left corner of the view: centered on `pos`, kept inside the world. */
export function camera(pos: Point, view: Size, bounds: Size): Point {
  const axis = (p: number, v: number, b: number) => (v >= b ? (b - v) / 2 : clamp(p - v / 2, 0, b - v))
  return { x: axis(pos.x, view.w, bounds.w), y: axis(pos.y, view.h, bounds.h) }
}
