import { describe, expect, it } from 'vitest'
import { camera, move, nearest, PLAYER_RADIUS, SPEED } from './movement'
import { INTERACTIVES, REACH, SOLIDS, SPAWN, WORLD } from './world'

const open = { w: 1000, h: 1000 }

describe('move', () => {
  it('walks at SPEED units per second', () => {
    expect(move({ x: 500, y: 500 }, { x: 1, y: 0 }, 0.05, [], open).x).toBeCloseTo(500 + SPEED * 0.05)
  })

  it('is not faster on diagonals', () => {
    const p = move({ x: 500, y: 500 }, { x: 1, y: 1 }, 0.05, [], open)
    expect(Math.hypot(p.x - 500, p.y - 500)).toBeCloseTo(SPEED * 0.05)
  })

  it('keeps partial joystick input slower than full speed', () => {
    expect(move({ x: 500, y: 500 }, { x: 0.5, y: 0 }, 0.05, [], open).x).toBeCloseTo(500 + SPEED * 0.025)
  })

  it('stops at a wall but still slides along it', () => {
    const wall = { x: 520, y: 0, w: 50, h: 1000 }
    let p = { x: 500, y: 500 }
    for (let i = 0; i < 20; i++) p = move(p, { x: 1, y: 1 }, 0.05, [wall], open)
    expect(p.x).toBeLessThanOrEqual(520 - PLAYER_RADIUS)
    expect(p.y).toBeGreaterThan(600)
  })

  it('does not tunnel through a wall after a long pause', () => {
    const wall = { x: 520, y: 0, w: 20, h: 1000 }
    expect(move({ x: 500, y: 500 }, { x: 1, y: 0 }, 60, [wall], open).x).toBeLessThan(520)
  })

  it('stays inside the world', () => {
    let p = { x: 20, y: 20 }
    for (let i = 0; i < 20; i++) p = move(p, { x: -1, y: -1 }, 0.05, [], open)
    expect(p).toEqual({ x: PLAYER_RADIUS, y: PLAYER_RADIUS })
  })
})

describe('nearest', () => {
  const items = [
    { id: 'a', x: 0, y: 0 },
    { id: 'b', x: 50, y: 0 },
  ]
  it('picks the closest item in range', () => {
    expect(nearest({ x: 40, y: 0 }, items, 60)?.id).toBe('b')
  })
  it('returns null when nothing is in range', () => {
    expect(nearest({ x: 500, y: 0 }, items, 60)).toBeNull()
  })
})

describe('camera', () => {
  it('follows the player and stops at the edges', () => {
    expect(camera({ x: 500, y: 0 }, { w: 200, h: 200 }, open)).toEqual({ x: 400, y: 0 })
    expect(camera({ x: 990, y: 990 }, { w: 200, h: 200 }, open)).toEqual({ x: 800, y: 800 })
  })
  it('centers the world when the screen is larger', () => {
    expect(camera({ x: 500, y: 500 }, { w: 1400, h: 200 }, open).x).toBe(-200)
  })
})

describe('world', () => {
  it('lets the player reach every interactive spot on foot', () => {
    const step = 10
    const key = (x: number, y: number) => `${x},${y}`
    const seen = new Set([key(SPAWN.x, SPAWN.y)])
    const queue = [SPAWN]
    const free = (x: number, y: number) =>
      x > PLAYER_RADIUS && y > PLAYER_RADIUS && x < WORLD.w - PLAYER_RADIUS && y < WORLD.h - PLAYER_RADIUS &&
      SOLIDS.every((s) => {
        const dx = x - Math.max(s.x, Math.min(x, s.x + s.w))
        const dy = y - Math.max(s.y, Math.min(y, s.y + s.h))
        return Math.hypot(dx, dy) >= PLAYER_RADIUS
      })
    const reached = new Set<string>()
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]
      const hit = nearest(p, INTERACTIVES, REACH)
      if (hit) reached.add(hit.id)
      for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const x = p.x + dx
        const y = p.y + dy
        if (seen.has(key(x, y)) || !free(x, y)) continue
        seen.add(key(x, y))
        queue.push({ x, y })
      }
    }
    expect([...reached].sort()).toEqual(INTERACTIVES.map((i) => i.id).sort())
  })
})
