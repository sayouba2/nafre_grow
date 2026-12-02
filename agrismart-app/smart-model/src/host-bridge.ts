import voiceLanguages from './config/voice-languages.json'
import { reportClips } from './field-status'

const channel = 'agrismart:request'
const replyChannel = 'agrismart:reply'

export type PhotoSource = 'camera' | 'library'
export type VoiceReportRequest = { language: string; clips: string[] }
// What the AgriSmart server returns from /api/sensors (humidity = soil moisture).
export type SensorReply = { temperature: number | null; humidity: number | null; connected: boolean }
export type PlantRequest = { imageBase64: string; cropType?: string; soil?: string }
export type PlantReport = {
  sante?: string
  stade_detecte?: string
  observation?: string
  anomalie?: { presente?: boolean; type?: string; gravite?: string; description?: string }
  recommandations?: string[]
}

type Actions = {
  'save-plots': { input: string; output: void }
  'save-device': { input: string; output: void }
  'pick-photo': { input: PhotoSource; output: string | null }
  'analyze-plant': { input: PlantRequest; output: PlantReport }
  'save-settings': { input: string; output: void }
  'play-report': { input: VoiceReportRequest; output: boolean }
  'stop-report': { input: null; output: void }
  'read-sensors': { input: null; output: SensorReply }
}

type Action = keyof Actions
type HostRequest = { [K in Action]: { id: number; type: typeof channel; action: K; value: Actions[K]['input'] } }[Action]

export function nativeBridge() {
  return (window as Window & { ReactNativeWebView?: { postMessage(data: string): void } }).ReactNativeWebView
}

export function hasHost() {
  return !!nativeBridge() || (window.parent !== window && !!document.getElementById('agrismart-plot-state'))
}

export function readHostRequest(message: unknown): HostRequest | null {
  let data = message
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { return null }
  }
  if (!data || typeof data !== 'object') return null
  const request = data as Partial<HostRequest>
  if (request.type !== channel || !Number.isSafeInteger(request.id)) return null
  switch (request.action) {
    case 'save-plots':
    case 'save-settings':
    case 'save-device': return typeof request.value === 'string' ? request as HostRequest : null
    case 'pick-photo': return request.value === 'camera' || request.value === 'library' ? request as HostRequest : null
    case 'analyze-plant': {
      const value = request.value
      if (!value || typeof value !== 'object' || typeof value.imageBase64 !== 'string' || !value.imageBase64.length || value.imageBase64.length > 10_000_000) return null
      if (value.cropType !== undefined && typeof value.cropType !== 'string') return null
      if (value.soil !== undefined && typeof value.soil !== 'string') return null
      return request as HostRequest
    }
    case 'play-report': {
      const value = request.value
      if (!value || typeof value !== 'object' || !voiceLanguages.some((language) => language.id === value.language)) return null
      if (!Array.isArray(value.clips) || value.clips.length > 10 || !value.clips.every((clip) => (reportClips as readonly string[]).includes(clip))) return null
      return request as HostRequest
    }
    case 'stop-report':
    case 'read-sensors': return request as HostRequest
    default: return null
  }
}

export function hostReply(id: number, ok: boolean, value?: unknown) {
  return { type: replyChannel, id, ok, value }
}

let nextId = 0

export function requestHost<K extends Action>(action: K, value: Actions[K]['input'], delay = 6000) {
  const bridge = nativeBridge()
  const id = ++nextId
  return new Promise<Actions[K]['output']>((resolve, reject) => {
    const receive = (event: MessageEvent) => {
      if (!bridge && event.source !== window.parent) return
      const reply = event.data
      if (reply?.type !== replyChannel || reply.id !== id) return
      clearTimeout(timeout)
      window.removeEventListener('message', receive)
      if (reply.ok) resolve(reply.value)
      else reject(new Error('Action indisponible'))
    }
    const timeout = window.setTimeout(() => {
      window.removeEventListener('message', receive)
      reject(new Error('Délai dépassé'))
    }, delay)
    window.addEventListener('message', receive)
    const request = { type: channel, id, action, value }
    if (bridge) bridge.postMessage(JSON.stringify(request))
    else window.parent.postMessage(request, '*')
  })
}

export function documentWithSeed(html: string, id: string, value: unknown) {
  const json = JSON.stringify(value).replaceAll('<', '\\u003c')
  return html.replace('</head>', () => `<script id="${id}" type="application/json">${json}</script></head>`)
}

export function readSeed(id: string, key: string) {
  const seed = document.getElementById(id)
  if (seed) return seed.textContent
  try { return window.localStorage.getItem(key) } catch { return null }
}
