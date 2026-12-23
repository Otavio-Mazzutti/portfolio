import { ArrowLeft, Download } from 'lucide-react'
import { AnimatePresence, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ProjectModal } from '../components/ui/ProjectModal'
import { LanguageToggle } from '../components/ui/LanguageToggle'
import { ThemeToggle } from '../components/ui/ThemeToggle'
import { buttonClass } from '../components/ui/buttonClass'
import { profile } from '../data/profile'
import { projects } from '../data/projects'
import { useTranslation } from '../hooks/useTranslation'
import { readStorage, STORAGE_KEYS, writeStorage } from '../lib/storage'
import { ContactPanel } from './ContactPanel'
import { createGame, type Game } from './engine'
import { Joystick } from './Joystick'
import type { Point } from './movement'
import { catchAt, parseVisited } from './progress'
import { useKeyboard } from './useKeyboard'
import { isPlace, PLACE_IDS, type InteractiveId, type PlaceId } from './world'

const HEADER_HEIGHT = 53

/** Which project each place opens. */
const PROJECT_SLUGS: Partial<Record<PlaceId, string>> = { farm: 'fazenda-inteligente', lake: 'data-lake' }

export default function GameMode({ onExit }: { onExit: () => void }) {
  const { t, l } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)
  const labelsRef = useRef(t.game.map)
  const catches = useRef(0)
  const [nearby, setNearby] = useState<InteractiveId | null>(null)
  const [open, setOpen] = useState<PlaceId | null>(null)
  const [raining, setRaining] = useState(false)
  const [started, setStarted] = useState(false)
  const [message, setMessage] = useState('')
  const [visited, setVisited] = useState(() => parseVisited(readStorage(STORAGE_KEYS.game)))

  useEffect(() => {
    if (!canvasRef.current) return
    const game = createGame(canvasRef.current, labelsRef.current, {
      topInset: HEADER_HEIGHT,
      onNearby: setNearby,
      onFirstStep: () => setStarted(true),
    })
    gameRef.current = game
    return () => {
      game.destroy()
      gameRef.current = null
    }
  }, [])

  useEffect(() => {
    labelsRef.current = t.game.map
    gameRef.current?.setLabels(t.game.map)
  }, [t])
  useEffect(() => {
    gameRef.current?.setReducedMotion(reducedMotion)
  }, [reducedMotion])
  useEffect(() => {
    gameRef.current?.setRaining(raining)
  }, [raining])
  useEffect(() => {
    gameRef.current?.setVisited(visited)
    writeStorage(STORAGE_KEYS.game, JSON.stringify(visited))
  }, [visited])

  const move = useCallback((input: Point) => gameRef.current?.setInput(input), [])
  const close = useCallback(() => setOpen(null), [])

  function act() {
    if (!nearby) return
    if (isPlace(nearby)) {
      move({ x: 0, y: 0 })
      setOpen(nearby)
      setVisited((v) => (v.includes(nearby) ? v : [...v, nearby]))
    } else if (nearby === 'rain') {
      setRaining(!raining)
      setMessage(raining ? t.game.rainStopped : t.game.rainStarted)
    } else {
      const format = catchAt(catches.current++)
      gameRef.current?.showCatch(format)
      setMessage(`${t.game.caught} .${format}`)
    }
  }

  useKeyboard({ enabled: open === null, onMove: move, onAction: act })

  const actionLabel = nearby === 'rain' && raining ? t.game.actions.rainOff : nearby ? t.game.actions[nearby] : null
  const project = open ? projects.find((p) => p.slug === PROJECT_SLUGS[open]) : undefined

  return (
    <main className="fixed inset-0 overflow-hidden bg-bg">
      <h1 className="sr-only">{t.game.title}</h1>
      <canvas ref={canvasRef} className="block size-full touch-none">
        {t.game.canvas}
      </canvas>

      <header
        style={{ height: HEADER_HEIGHT }}
        className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 border-b border-line bg-bg/80 px-3 backdrop-blur-md sm:px-5"
      >
        <button
          type="button"
          onClick={onExit}
          className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm text-muted transition-colors hover:bg-elevated hover:text-fg"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t.game.back}
        </button>
        <div className="flex items-center gap-1">
          <a
            href={l(profile.resume)}
            download
            aria-label={t.hero.downloadCv}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong bg-surface px-3 text-sm font-medium transition-colors hover:bg-elevated"
          >
            <Download size={15} aria-hidden="true" />
            <span className="hidden sm:inline">{t.hero.downloadCv}</span>
            <span className="sm:hidden">{t.game.cvShort}</span>
          </a>
          <LanguageToggle layoutId="game-lang-pill" />
          <ThemeToggle />
        </div>
      </header>

      <p className="absolute top-17 right-4 rounded-full border border-line bg-bg/80 px-3 py-1.5 font-mono text-[12px] text-muted backdrop-blur sm:right-6">
        <span className="text-fg">
          {visited.length} {t.game.of} {PLACE_IDS.length}
        </span>{' '}
        {t.game.places}
      </p>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <Joystick onMove={move} />
        <div className="flex flex-1 justify-end pointer-fine:justify-center">
          {actionLabel ? (
            <button type="button" onClick={act} className={buttonClass('primary', 'pointer-events-auto shadow-lg')}>
              <kbd className="rounded border border-bg/30 px-1.5 font-mono text-xs pointer-coarse:hidden">E</kbd>
              {actionLabel}
            </button>
          ) : started ? null : (
            <p className="rounded-2xl border border-line bg-bg/80 px-4 py-2.5 text-sm text-muted backdrop-blur">
              <span className="pointer-coarse:hidden">{t.game.hintKeys}</span>
              <span className="hidden pointer-coarse:inline">{t.game.hintTouch}</span>
            </p>
          )}
        </div>
      </div>
      <output className="sr-only" aria-live="polite">
        {message}
      </output>

      <AnimatePresence>
        {project ? <ProjectModal key={project.slug} project={project} onClose={close} /> : null}
        {open === 'post' ? <ContactPanel key="post" onClose={close} /> : null}
      </AnimatePresence>
    </main>
  )
}
