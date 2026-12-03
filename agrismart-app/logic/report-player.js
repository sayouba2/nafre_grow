import { Asset } from 'expo-asset'
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import { voiceClip, voiceClips, fallbackLanguage } from '../assets/audio'

// Plays the voice report clips one after another. Only one report plays at a
// time: starting a new one or calling stopReport() ends the current one.
//
// Clips are downloaded to the phone before playing (preloadVoice), so a slow
// Wi-Fi only delays the start of the report, never the gap between two clips.
// In development (Expo Go) the recordings come from the computer running Expo;
// in an installed app they are already on the phone and this is instant.

// Safety net if a clip never reports that it finished (the longest is ~8 s).
const CLIP_TIMEOUT = 15000
// How long the first report may wait for its clips to download.
const PRELOAD_TIMEOUT = 20000

// One download per recording for the whole app run.
const downloads = new Map()

function download(source) {
  if (!downloads.has(source)) {
    const asset = Asset.fromModule(source)
    const pending = asset.downloadAsync().then(
      () => asset.localUri ?? asset.uri,
      () => {
        downloads.delete(source) // try again next time
        return null
      },
    )
    downloads.set(source, pending)
  }
  return downloads.get(source)
}

// Start downloading every clip of a language (and the fallback language)
// in the background. Safe to call several times.
export function preloadVoice(language) {
  for (const id of new Set([language, fallbackLanguage])) {
    for (const source of Object.values(voiceClips[id] ?? {})) void download(source)
  }
}

let current = null

export function stopReport() {
  current?.stop()
}

export async function playReport(language, clips) {
  stopReport()

  let stopped = false
  let finishClip = null
  let player = null
  let cancel
  const cancelled = new Promise((resolve) => { cancel = resolve })
  const session = {
    stop() {
      stopped = true
      player?.pause()
      finishClip?.()
      cancel()
    },
  }
  current = session

  try {
    // Wait for the clips of this report to be on the phone.
    const sources = clips.map((clip) => voiceClip(language, clip)).filter(Boolean)
    const ready = Promise.all(sources.map(download))
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), PRELOAD_TIMEOUT))
    const files = await Promise.race([ready, timeout, cancelled])
    if (stopped) return false

    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {})
    player = createAudioPlayer(null)

    for (let index = 0; index < sources.length; index++) {
      if (stopped) break
      // Downloaded file when available, otherwise stream it as before.
      const uri = files?.[index]
      const source = uri ? { uri } : sources[index]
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
    player?.remove()
    if (current === session) current = null
  }
  return !stopped
}
