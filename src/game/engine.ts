import { drawScene, readPalette, type Facing, type MapLabels, type Scene } from './draw'
import { camera, move, nearest, type Point } from './movement'
import type { Format } from './progress'
import { INTERACTIVES, REACH, SOLIDS, SPAWN, WORLD, type InteractiveId, type PlaceId } from './world'

/** How long a fished file stays above the character, in seconds. */
const FISH_TIME = 2.2

export interface GameOptions {
  /** Height in CSS pixels covered by the header; the map is framed below it. */
  topInset: number
  onNearby: (id: InteractiveId | null) => void
  onFirstStep: () => void
}

export interface Game {
  /** Direction with length 0 to 1; anything longer is shortened to 1. */
  setInput: (input: Point) => void
  setLabels: (labels: MapLabels) => void
  setRaining: (raining: boolean) => void
  setVisited: (visited: readonly PlaceId[]) => void
  showCatch: (format: Format) => void
  setReducedMotion: (reduced: boolean) => void
  destroy: () => void
}

function facingFor(input: Point): Facing {
  if (Math.abs(input.x) > Math.abs(input.y)) return input.x > 0 ? 'right' : 'left'
  return input.y > 0 ? 'down' : 'up'
}

export function createGame(canvas: HTMLCanvasElement, initialLabels: MapLabels, options: GameOptions): Game {
  const ctx = canvas.getContext('2d')
  let labels = initialLabels
  let input: Point = { x: 0, y: 0 }
  let palette: ReturnType<typeof readPalette> | null = null
  let last: number | null = null
  let frame = 0
  let moved = false
  let reducedMotion = false
  const scene: Scene = {
    time: 0,
    player: SPAWN,
    facing: 'down',
    stride: null,
    raining: false,
    tractor: 0,
    nearby: null,
    visited: [],
    fish: null,
  }

  function update(dt: number) {
    if (!reducedMotion) {
      scene.time += dt
      if (!scene.raining) scene.tractor += dt * 46
    }
    if (scene.fish) {
      scene.fish.age += dt
      if (scene.fish.age > FISH_TIME) scene.fish = null
    }

    if (input.x || input.y) {
      scene.player = move(scene.player, input, dt, SOLIDS, WORLD)
      scene.facing = facingFor(input)
      scene.stride = (scene.stride ?? 0) + dt * 11
      if (!moved) {
        moved = true
        options.onFirstStep()
      }
    } else {
      scene.stride = null
    }

    const nearby = nearest(scene.player, INTERACTIVES, REACH)?.id ?? null
    if (nearby !== scene.nearby) {
      scene.nearby = nearby
      options.onNearby(nearby)
    }
  }

  function render() {
    if (!ctx) return
    palette ??= readPalette()
    const { clientWidth, clientHeight } = canvas
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const width = Math.round(clientWidth * ratio)
    const height = Math.round(clientHeight * ratio)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    const visibleHeight = clientHeight - options.topInset
    const zoom = Math.max(0.85, Math.min(clientWidth / 900, visibleHeight / 620, 1.6))
    const view = camera(scene.player, { w: clientWidth / zoom, h: visibleHeight / zoom }, WORLD)

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = palette.bg
    ctx.fillRect(0, 0, width, height)
    const scale = zoom * ratio
    ctx.setTransform(scale, 0, 0, scale, -view.x * scale, options.topInset * ratio - view.y * scale)
    drawScene(ctx, palette, scene, labels)
  }

  function tick(now: number) {
    const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
    last = now
    update(dt)
    render()
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)

  // The theme is a class on <html>; colors are read again on the next frame.
  const themeObserver = new MutationObserver(() => (palette = null))
  themeObserver.observe(document.documentElement, { attributeFilter: ['class'] })

  return {
    setInput: (next) => {
      input = next
    },
    setLabels: (next) => {
      labels = next
    },
    setRaining: (raining) => {
      scene.raining = raining
    },
    setVisited: (visited) => {
      scene.visited = visited
    },
    showCatch: (format) => {
      scene.fish = { format, age: 0 }
    },
    setReducedMotion: (reduced) => {
      reducedMotion = reduced
    },
    destroy: () => {
      cancelAnimationFrame(frame)
      themeObserver.disconnect()
    },
  }
}
