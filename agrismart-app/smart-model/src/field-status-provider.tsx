import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useDevice } from './device'
import { classifyField, cropThresholds, type FieldLevels, type Readings } from './field-status'

// Number of recent readings averaged before classifying (one every 3 s).
const SMOOTHING_WINDOW = 5

export type FieldStatus = {
  crop: string | null
  supported: boolean
  // Averaged values, the ones the levels were computed from.
  readings: Readings | null
  levels: FieldLevels | null
}

const FieldStatusContext = createContext<FieldStatus>({ crop: null, supported: false, readings: null, levels: null })

export function useFieldStatus() {
  return useContext(FieldStatusContext)
}

export function FieldStatusProvider({ field, crop, children }: { field: string; crop: string | null; children: ReactNode }) {
  const { device, sourceSince } = useDevice()
  const lastSourceSince = useRef(sourceSince)
  const recent = useRef<{ at: number; readings: Readings }[]>([])
  // Last levels per field, so the hysteresis remembers each field separately.
  const memory = useRef(new Map<string, FieldLevels>())
  const [status, setStatus] = useState<FieldStatus>({ crop, supported: !!cropThresholds(crop ?? undefined), readings: null, levels: null })

  const updatedAt = device?.updatedAt
  const moisture = device?.sensors.moisture
  const temperature = device?.sensors.temperature

  useEffect(() => {
    const thresholds = cropThresholds(crop ?? undefined)
    // Switching from simulated to real readings: don't average the two together.
    if (lastSourceSince.current !== sourceSince) {
      lastSourceSince.current = sourceSince
      recent.current = []
      memory.current.clear()
    }
    if (updatedAt === undefined || moisture === undefined || temperature === undefined) {
      recent.current = []
      setStatus({ crop, supported: !!thresholds, readings: null, levels: null })
      return
    }
    if (updatedAt >= sourceSince && recent.current.at(-1)?.at !== updatedAt) {
      recent.current = [...recent.current, { at: updatedAt, readings: { moisture, temperature } }].slice(-SMOOTHING_WINDOW)
    }
    const count = recent.current.length
    if (count === 0) return
    const average = (key: keyof Readings) => Math.round(recent.current.reduce((sum, entry) => sum + entry.readings[key], 0) / count * 10) / 10
    const readings = { moisture: average('moisture'), temperature: average('temperature') }
    if (!thresholds) {
      setStatus({ crop, supported: false, readings, levels: null })
      return
    }
    const levels = classifyField(readings, thresholds, memory.current.get(field) ?? null)
    memory.current.set(field, levels)
    setStatus({ crop, supported: true, readings, levels })
  }, [field, crop, sourceSince, updatedAt, moisture, temperature])

  return <FieldStatusContext.Provider value={status}>{children}</FieldStatusContext.Provider>
}
