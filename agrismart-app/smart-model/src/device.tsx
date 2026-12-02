import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { loadDevice, storeDevice, type DeviceMode, type SavedDevice, type SensorData } from './device-storage'

function rand(min: number, max: number, digits = 1) {
  return Number((Math.random() * (max - min) + min).toFixed(digits))
}

// Simulated sensor. Moisture and temperature drift a little from the previous
// reading, like a real field, instead of jumping to a new random value each time.
// They are pulled gently back toward a typical value and kept within bounds.
const drift = {
  moisture: { start: [20, 45], step: 1.2, center: 30, bounds: [8, 65] },
  temperature: { start: [22, 34], step: 0.4, center: 28, bounds: [10, 42] },
} as const

function next(previous: number | undefined, settings: (typeof drift)[keyof typeof drift]) {
  if (previous === undefined || !Number.isFinite(previous)) return rand(settings.start[0], settings.start[1])
  const pull = (settings.center - previous) * 0.03
  const value = previous + pull + (Math.random() * 2 - 1) * settings.step
  return Number(Math.min(settings.bounds[1], Math.max(settings.bounds[0], value)).toFixed(1))
}

function measure(mode: DeviceMode, previous?: SensorData): SavedDevice {
  const sensors: SensorData = {
    N: rand(120, 280, 0), P: rand(40, 120, 0), K: rand(80, 200, 0),
    moisture: next(previous?.moisture, drift.moisture), EC: rand(0.8, 2.4, 2),
    temperature: next(previous?.temperature, drift.temperature),
  }
  return { mode, sensors, updatedAt: Date.now() }
}

type DeviceContextValue = {
  device: SavedDevice | null
  connecting: boolean
  saving: boolean
  error: boolean
  connect(): void
  setMode(mode: DeviceMode): void
  refresh(): void
}
const DeviceContext = createContext<DeviceContextValue | null>(null)

export function useDevice() {
  const value = useContext(DeviceContext)
  if (!value) throw new Error('Capteur indisponible')
  return value
}

export function DeviceProvider({ children }: { children: ReactNode }) {
  const [device, setDevice] = useState(loadDevice)
  const [connecting, setConnecting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const connectTimer = useRef<number | null>(null)
  const pendingSave = useRef(false)

  useEffect(() => () => {
    if (connectTimer.current !== null) window.clearTimeout(connectTimer.current)
  }, [])

  const mode = device?.mode
  useEffect(() => {
    if (mode !== 'running') return
    const timer = window.setInterval(() => {
      if (!pendingSave.current) setDevice((current) => measure('running', current?.sensors))
    }, 3000)
    return () => window.clearInterval(timer)
  }, [mode])

  async function save(next: SavedDevice) {
    if (pendingSave.current) return
    pendingSave.current = true
    setSaving(true)
    setError(false)
    try {
      await storeDevice(next)
      setDevice(next)
    } catch {
      setError(true)
    } finally {
      pendingSave.current = false
      setSaving(false)
    }
  }

  function connect() {
    if (device || connectTimer.current !== null) return
    setError(false)
    setConnecting(true)
    connectTimer.current = window.setTimeout(async () => {
      try { await save(measure('running')) } finally {
        connectTimer.current = null
        setConnecting(false)
      }
    }, 2000)
  }

  function setMode(next: DeviceMode) {
    if (device && device.mode !== next) void save({ ...device, mode: next })
  }

  function refresh() {
    if (device) void save(measure(device.mode, device.sensors))
  }

  return <DeviceContext.Provider value={{ device, connecting, saving, error, connect, setMode, refresh }}>{children}</DeviceContext.Provider>
}
