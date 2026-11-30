import { documentWithSeed, hasHost, readSeed, requestHost } from './host-bridge'

export type SensorData = { N: number; P: number; K: number; moisture: number; EC: number; temperature: number }
export type DeviceMode = 'running' | 'paused' | 'stopped'
export type SavedDevice = { mode: DeviceMode; sensors: SensorData; updatedAt: number }

export const deviceStorageKey = 'agrismart.device.v1'
const seedId = 'agrismart-device-state'

export function isDevice(value: unknown): value is SavedDevice {
  if (!value || typeof value !== 'object') return false
  const device = value as Partial<SavedDevice>
  return (device.mode === 'running' || device.mode === 'paused' || device.mode === 'stopped')
    && typeof device.updatedAt === 'number' && Number.isFinite(device.updatedAt)
    && !!device.sensors && (['N', 'P', 'K', 'moisture', 'EC', 'temperature'] as const).every((key) => Number.isFinite(device.sensors?.[key]))
}

export function parseDevice(serialized: string | null) {
  if (serialized === null) return null
  try {
    const data: unknown = JSON.parse(serialized)
    return isDevice(data) ? data : null
  } catch { return null }
}

export function documentWithDevice(html: string, serialized: string | null) {
  return documentWithSeed(html, seedId, parseDevice(serialized))
}

export function loadDevice() {
  return parseDevice(readSeed(seedId, deviceStorageKey))
}

export async function storeDevice(device: SavedDevice) {
  const value = JSON.stringify(device)
  if (hasHost()) await requestHost('save-device', value)
  else window.localStorage.setItem(deviceStorageKey, value)
}
