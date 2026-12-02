import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import { voiceClip } from '../assets/audio'

// Plays the voice report clips one after another. Only one report plays at a
// time: starting a new one or calling stopReport() ends the current one.

// Safety net if a clip never reports that it finished.
const CLIP_TIMEOUT = 30000

let current = null

export function stopReport() {
  current?.stop()
}

export async function playReport(language, clips) {
  stopReport()
  await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})

  const player = createAudioPlayer(null)
  let stopped = false
  let finishClip = null
  const session = {
    stop() {
      stopped = true
      player.pause()
      finishClip?.()
    },
  }
  current = session

  try {
    for (const clip of clips) {
      if (stopped) break
      const source = voiceClip(language, clip)
      if (!source) continue
      await new Promise((resolve) => {
        let done = false
        const finish = () => {
          if (done) return
          done = true
          clearTimeout(timer)
          subscription.remove()
          resolve()
        }
        finishClip = finish
        const timer = setTimeout(finish, CLIP_TIMEOUT)
        const subscription = player.addListener('playbackStatusUpdate', (status) => {
          if (status.didJustFinish) finish()
        })
        player.replace(source)
        player.play()
      })
    }
  } finally {
    finishClip = null
    player.remove()
    if (current === session) current = null
  }
  return !stopped
}
