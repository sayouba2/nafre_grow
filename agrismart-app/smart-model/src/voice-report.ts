import { useEffect, useRef, useState } from 'react'
import { useDevice } from './device'
import { useFieldStatus } from './field-status-provider'
import { buildReport } from './field-status'
import { hasHost, requestHost } from './host-bridge'
import { loadSettings } from './settings-storage'

// The page decides what to say; the app plays the recordings (expo-audio).
// Returns `toggle()`, which gives back a message to show when nothing can be played.
export function useVoiceReport() {
  const { device } = useDevice()
  const status = useFieldStatus()
  const [playing, setPlaying] = useState(false)
  const session = useRef(0)

  // Each screen has its own speaker button, so leaving a screen stops its report.
  useEffect(() => () => {
    if (session.current > 0 && hasHost()) void requestHost('stop-report', null).catch(() => {})
  }, [])

  function toggle(): string | null {
    if (!hasHost()) return 'La lecture audio n’est disponible que dans l’application.'
    if (playing) {
      session.current += 1
      setPlaying(false)
      void requestHost('stop-report', null).catch(() => {})
      return null
    }
    if (!device) return 'Connecte le capteur pour écouter le rapport.'
    if (!status.levels) return 'Les seuils ne sont pas encore définis pour cette culture.'
    const id = ++session.current
    setPlaying(true)
    requestHost('play-report', { language: loadSettings().voiceLanguage, clips: buildReport(status.levels) }, 180000)
      .catch(() => {})
      .finally(() => { if (session.current === id) setPlaying(false) })
    return null
  }

  return { playing, toggle }
}
