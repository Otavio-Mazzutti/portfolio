import { MotionConfig } from 'motion/react'
import { lazy, Suspense } from 'react'
import { Footer } from './components/layout/Footer'
import { Header } from './components/layout/Header'
import { About } from './components/sections/About'
import { Contact } from './components/sections/Contact'
import { Experience } from './components/sections/Experience'
import { GitHub } from './components/sections/GitHub'
import { Hero } from './components/sections/Hero'
import { Projects } from './components/sections/Projects'
import { TechStack } from './components/sections/TechStack'
import { LanguageProvider } from './contexts/LanguageContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { GameUnavailable } from './game/GameUnavailable'
import { useGameMode } from './hooks/useGameMode'
import { useTranslation } from './hooks/useTranslation'

// Downloaded only when someone opens the game.
const GameMode = lazy(() => import('./game/GameMode').catch(() => ({ default: GameUnavailable })))

function SkipLink() {
  const { t } = useTranslation()
  return (
    <a
      href="#main"
      className="fixed top-3 left-3 z-[100] -translate-y-20 rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg transition-transform focus:translate-y-0"
    >
      {t.a11y.skipToContent}
    </a>
  )
}

function Divider() {
  return (
    <div aria-hidden="true" className="container-page">
      <div className="h-px bg-line" />
    </div>
  )
}

function Loading() {
  const { t } = useTranslation()
  return <p className="flex min-h-dvh items-center justify-center text-muted">{t.game.loading}</p>
}

function Site({ onPlay }: { onPlay: () => void }) {
  return (
    <>
      <SkipLink />
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">
        <Hero onPlay={onPlay} />
        <Divider />
        <About />
        <Experience />
        <Divider />
        <TechStack />
        <Projects />
        <Divider />
        <GitHub />
        <Contact />
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  const { playing, enter, exit } = useGameMode()

  return (
    <ThemeProvider>
      <LanguageProvider>
        <MotionConfig reducedMotion="user">
          {playing ? (
            <Suspense fallback={<Loading />}>
              <GameMode onExit={exit} />
            </Suspense>
          ) : (
            <Site onPlay={enter} />
          )}
        </MotionConfig>
      </LanguageProvider>
    </ThemeProvider>
  )
}
