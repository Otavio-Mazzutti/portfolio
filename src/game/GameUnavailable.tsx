import { useTranslation } from '../hooks/useTranslation'
import { Button } from '../components/ui/Button'

/** Shown when the game code cannot be downloaded. */
export function GameUnavailable({ onExit }: { onExit: () => void }) {
  const { t } = useTranslation()
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <p role="alert" className="text-muted">
        {t.game.loadFailed}
      </p>
      <Button onClick={onExit}>{t.game.back}</Button>
    </main>
  )
}
