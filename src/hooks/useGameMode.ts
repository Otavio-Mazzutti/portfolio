import { useCallback, useEffect, useState } from 'react'

const PARAM = 'jogar'

const isPlayingUrl = () => new URLSearchParams(window.location.search).has(PARAM)

/** Keeps the game open or closed in the URL (`/?jogar`), so it can be linked and the back button works. */
export function useGameMode() {
  const [playing, setPlaying] = useState(isPlayingUrl)

  useEffect(() => {
    const sync = () => setPlaying(isPlayingUrl())
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  const enter = useCallback(() => {
    window.history.pushState(null, '', `/?${PARAM}`)
    window.scrollTo(0, 0)
    setPlaying(true)
  }, [])

  const exit = useCallback(() => {
    window.history.pushState(null, '', '/')
    window.scrollTo(0, 0)
    setPlaying(false)
  }, [])

  return { playing, enter, exit }
}
