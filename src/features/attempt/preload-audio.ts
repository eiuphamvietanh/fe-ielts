import { useEffect } from 'react'

/** Downloads a recording in the background, so the next part starts without a wait. */
export function usePreloadedAudio(url: string | null | undefined) {
  useEffect(() => {
    if (!url) return
    const audio = new Audio()
    audio.preload = 'auto'
    audio.src = url
    return () => audio.removeAttribute('src')
  }, [url])
}
