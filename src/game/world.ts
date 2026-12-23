import type { Point, Rect, Size } from './movement'

export const WORLD: Size = { w: 1680, h: 1200 }
export const SPAWN: Point = { x: 840, y: 660 }

export const PLACE_IDS = ['farm', 'lake', 'post'] as const
export type PlaceId = (typeof PLACE_IDS)[number]
export type InteractiveId = PlaceId | 'rain' | 'fishing'

export const isPlace = (id: InteractiveId): id is PlaceId => PLACE_IDS.some((place) => place === id)

/** Spots where the action button does something. */
export const INTERACTIVES: (Point & { id: InteractiveId })[] = [
  { id: 'farm', x: 130, y: 196 },
  { id: 'rain', x: 380, y: 284 },
  { id: 'lake', x: 408, y: 688 },
  { id: 'fishing', x: 296, y: 600 },
  { id: 'post', x: 270, y: 1030 },
]
export const REACH = 56

export const BARN: Rect = { x: 60, y: 60, w: 140, h: 104 }
export const FIELD: Rect = { x: 244, y: 60, w: 276, h: 190 }
export const LAKE = { x: 210, y: 600, rx: 156, ry: 112 }
export const PIER: Rect = { x: 278, y: 566, w: 106, h: 68 }
export const POST: Rect = { x: 190, y: 880, w: 160, h: 104 }
export const HOUSE: Rect = { x: 770, y: 490, w: 140, h: 104 }

/** Places of the full map that are not built yet. */
export const LOTS: (Rect & { id: 'ufu' | 'bank' | 'workshop' | 'septa' | 'rcdnc' })[] = [
  { id: 'ufu', x: 750, y: 130, w: 180, h: 110 },
  { id: 'bank', x: 1310, y: 130, w: 180, h: 110 },
  { id: 'workshop', x: 1310, y: 490, w: 180, h: 110 },
  { id: 'septa', x: 750, y: 880, w: 180, h: 110 },
  { id: 'rcdnc', x: 1310, y: 880, w: 180, h: 110 },
]

export const ROADS: [Point, Point][] = [
  [{ x: 130, y: 330 }, { x: 1400, y: 330 }],
  [{ x: 408, y: 720 }, { x: 1400, y: 720 }],
  [{ x: 270, y: 1066 }, { x: 1400, y: 1066 }],
  [{ x: 590, y: 330 }, { x: 590, y: 1066 }],
  [{ x: 1120, y: 330 }, { x: 1120, y: 1066 }],
]

export const TREES: Point[] = [
  { x: 40, y: 420 }, { x: 400, y: 440 }, { x: 480, y: 540 }, { x: 60, y: 780 }, { x: 330, y: 800 },
  { x: 80, y: 960 }, { x: 460, y: 940 }, { x: 680, y: 100 }, { x: 1010, y: 210 }, { x: 1230, y: 110 },
  { x: 1580, y: 240 }, { x: 700, y: 520 }, { x: 980, y: 580 }, { x: 700, y: 850 }, { x: 1010, y: 930 },
  { x: 1230, y: 560 }, { x: 1590, y: 620 }, { x: 1240, y: 900 }, { x: 1580, y: 1010 }, { x: 860, y: 430 },
]

/** The lake as horizontal slices, leaving the pier free to walk on. */
function lakeSolids(): Rect[] {
  const slice = 14
  const rects: Rect[] = []
  for (let y = LAKE.y - LAKE.ry; y < LAKE.y + LAKE.ry; y += slice) {
    const offset = (y + slice / 2 - LAKE.y) / LAKE.ry
    const half = LAKE.rx * Math.sqrt(Math.max(0, 1 - offset * offset))
    const onPier = y + slice > PIER.y && y < PIER.y + PIER.h
    const right = onPier ? PIER.x : LAKE.x + half
    rects.push({ x: LAKE.x - half, y, w: right - (LAKE.x - half), h: slice })
  }
  return rects
}

export const SOLIDS: Rect[] = [
  BARN,
  FIELD,
  POST,
  HOUSE,
  ...LOTS,
  ...lakeSolids(),
  ...TREES.map(({ x, y }) => ({ x: x - 5, y: y - 6, w: 10, h: 8 })),
]
