import { useEffect, useEffectEvent } from 'react'
import type { Point } from './movement'

/** Physical keys, so WASD keeps its shape on any keyboard layout. */
const DIRECTIONS: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
}

interface KeyboardOptions {
  enabled: boolean
  onMove: (input: Point) => void
  onAction: () => void
}

export function useKeyboard({ enabled, onMove, onAction }: KeyboardOptions) {
  const move = useEffectEvent(onMove)
  const action = useEffectEvent(onAction)

  useEffect(() => {
    if (!enabled) return
    const held = new Set<string>()

    const update = () => {
      let x = 0
      let y = 0
      for (const code of held) {
        x += DIRECTIONS[code][0]
        y += DIRECTIONS[code][1]
      }
      move({ x: Math.sign(x), y: Math.sign(y) })
    }
    const release = () => {
      held.clear()
      update()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.code in DIRECTIONS) {
        event.preventDefault()
        held.add(event.code)
        update()
        return
      }
      // Enter on a focused button or link already activates it.
      const onControl = event.target instanceof Element && event.target.closest('a, button')
      if (!event.repeat && (event.code === 'KeyE' || (event.code === 'Enter' && !onControl))) {
        event.preventDefault()
        action()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (held.delete(event.code)) update()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    // A key released in another window never fires keyup here.
    window.addEventListener('blur', release)
    return () => {
      release()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
    }
  }, [enabled])
}
