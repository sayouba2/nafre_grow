import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { loadDevice, storeDevice, type DeviceMode, type SavedDevice, type SensorData } from './device-storage'
import { hasHost, requestHost } from './host-bridge'

// Two sources of readings:
// - "simulated": the default when the app starts. Values drift a little at each
//   reading, like a real field, so the screens can be shown without hardware.
// - "sensor": after "Connecter le capteur" succeeds, readings come from the
//   AgriSmart server (/api/sensors), which reads the ESP32.

export type DeviceSource = 'simulated' | 'sensor'
type Reading = Pick<SensorData, 'moisture' | 'temperature'>

const POLL_INTERVAL = 3000

function rand(min: number, max: number, digits = 1) {
  return Number((Math.random() * (max - min) + min).toFixed(digits))
}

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

function simulate(previous?: SensorData): Reading {
  return { moisture: next(previous?.moisture, drift.moisture), temperature: next(previous?.temperature, drift.temperature) }
}

class SensorProblem extends Error {}

async function readSensor(): Promise<Reading> {
  if (!hasHost()) throw new SensorProblem('Le capteur n’est accessible que depuis l’application.')
  let reply
  try {
    reply = await requestHost('read-sensors', null, 8000)
  } catch {
    throw new SensorProblem('Serveur AgriSmart injoignable. Vérifie qu’il est démarré et que le téléphone est sur le même Wi-Fi.')
  }
  const { temperature, humidity, connected } = reply ?? {}
  if (!connected || !Number.isFinite(temperature) || !Number.isFinite(humidity)) {
    throw new SensorProblem('Le serveur ne reçoit pas de mesures du capteur. Vérifie que le capteur est allumé et connecté au Wi-Fi.')
  }
  return { temperature: temperature as number, moisture: humidity as number }
}

function withReading(mode: DeviceMode, previous: SensorData | undefined, reading: Reading): SavedDevice {
  // N, P, K and EC have no sensor yet: they are kept at 0 and hidden on screen.
  const sensors: SensorData = { N: 0, P: 0, K: 0, EC: 0, ...previous, ...reading }
  return { mode, sensors, updatedAt: Date.now() }
}

// The app always starts on simulated values; only the run mode is remembered.
function startDevice(): SavedDevice {
  return withReading(loadDevice()?.mode ?? 'running', undefined, simulate())
}

type DeviceContextValue = {
  device: SavedDevice
  source: DeviceSource
  // Time of the first reading from the current source: older readings are from the other one.
  sourceSince: number
  connecting: boolean
  saving: boolean
  error: boolean
  // Why the last sensor attempt or reading failed, or null.
  problem: string | null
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
  const [device, setDevice] = useState(startDevice)
  const [source, setSource] = useState<DeviceSource>('simulated')
  const [sourceSince, setSourceSince] = useState(0)
  const [connecting, setConnecting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const pendingSave = useRef(false)

  function report(failure: unknown) {
    setProblem(failure instanceof SensorProblem ? failure.message : 'Lecture du capteur impossible.')
  }

  // While running, take a reading every few seconds from the current source.
  const mode = device.mode
  useEffect(() => {
    if (mode !== 'running') return
    let active = true
    const tick = () => {
      if (pendingSave.current) return
      if (source === 'simulated') {
        setDevice((current) => withReading(current.mode, current.sensors, simulate(current.sensors)))
        return
      }
      readSensor().then(
        (reading) => {
          if (!active || pendingSave.current) return
          setProblem(null)
          setDevice((current) => withReading(current.mode, current.sensors, reading))
        },
        (failure) => { if (active) report(failure) },
      )
    }
    const timer = window.setInterval(tick, POLL_INTERVAL)
    return () => { active = false; window.clearInterval(timer) }
  }, [mode, source])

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

  // Try the real sensor. On success, switch to it; otherwise stay on simulated values.
  async function connect() {
    if (source === 'sensor' || connecting) return
    setProblem(null)
    setConnecting(true)
    try {
      const first = withReading('running', device.sensors, await readSensor())
      await save(first)
      setSourceSince(first.updatedAt)
      setSource('sensor')
    } catch (failure) {
      report(failure)
    } finally {
      setConnecting(false)
    }
  }

  function setMode(next: DeviceMode) {
    if (device.mode !== next) void save({ ...device, mode: next })
  }

  async function refresh() {
    if (source === 'simulated') {
      void save(withReading(device.mode, device.sensors, simulate(device.sensors)))
      return
    }
    try {
      const reading = await readSensor()
      setProblem(null)
      await save(withReading(device.mode, device.sensors, reading))
    } catch (failure) {
      report(failure)
    }
  }

  return <DeviceContext.Provider value={{ device, source, sourceSince, connecting, saving, error, problem, connect, setMode, refresh }}>{children}</DeviceContext.Provider>
}
