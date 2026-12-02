import { documentWithSeed, hasHost, readSeed, requestHost } from './host-bridge'
import voiceLanguages from './config/voice-languages.json'

export type Settings = { voiceLanguage: string }

export const settingsStorageKey = 'agrismart.settings.v1'
const seedId = 'agrismart-settings-state'
export const defaultSettings: Settings = { voiceLanguage: voiceLanguages[0].id }

export function isSettings(value: unknown): value is Settings {
  if (!value || typeof value !== 'object') return false
  const { voiceLanguage } = value as Partial<Settings>
  return typeof voiceLanguage === 'string' && voiceLanguages.some((language) => language.id === voiceLanguage && language.available)
}

export function parseSettings(serialized: string | null) {
  if (serialized === null) return null
  try {
    const data: unknown = JSON.parse(serialized)
    return isSettings(data) ? data : null
  } catch { return null }
}

export function documentWithSettings(html: string, serialized: string | null) {
  return documentWithSeed(html, seedId, parseSettings(serialized))
}

// The seed in the page is only read once; later changes live in `current`.
let current: Settings | null = null

export function loadSettings(): Settings {
  current ??= parseSettings(readSeed(seedId, settingsStorageKey)) ?? defaultSettings
  return current
}

export async function storeSettings(settings: Settings) {
  const value = JSON.stringify(settings)
  if (hasHost()) await requestHost('save-settings', value)
  else window.localStorage.setItem(settingsStorageKey, value)
  current = settings
}
