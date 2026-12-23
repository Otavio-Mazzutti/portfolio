import { useState, type PointerEvent } from 'react'
import type { Point } from './movement'

const RADIUS = 44
const DEAD_ZONE = 0.15
const CENTER: Point = { x: 0, y: 0 }

/** On-screen stick for touch devices. Keyboard users move with the keys instead. */
export function Joystick({ onMove }: { onMove: (input: Point) => void }) {
  const [knob, setKnob] = useState(CENTER)

  function drag(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left - rect.width / 2) / RADIUS
    const y = (event.clientY - rect.top - rect.height / 2) / RADIUS
    const length = Math.hypot(x, y)
    const scale = Math.max(1, length)
    const next = length < DEAD_ZONE ? CENTER : { x: x / scale, y: y / scale }
    setKnob(next)
    onMove(next)
  }

  function release() {
    setKnob(CENTER)
    onMove(CENTER)
  }

  return (
    <div
      aria-hidden="true"
      data-testid="joystick"
      className="pointer-events-auto hidden size-32 touch-none items-center justify-center rounded-full border border-line-strong bg-surface/70 backdrop-blur select-none pointer-coarse:flex"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        drag(event)
      }}
      onPointerMove={drag}
      onLostPointerCapture={release}
    >
      <div
        className="size-13 rounded-full border border-subtle bg-elevated"
        style={{ transform: `translate(${knob.x * RADIUS}px, ${knob.y * RADIUS}px)` }}
      />
    </div>
  )
}
