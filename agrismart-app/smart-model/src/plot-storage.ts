import { documentWithSeed, hasHost, readSeed, requestHost } from "./host-bridge"

export type Plot = {
  name: string
  area: number | null
  crop: string
  soil: string
}

export const plotStorageKey = 'agrismart.plots.v1'
const seedId = 'agrismart-plot-state'

function isPlot(value: unknown): value is Plot {
  if (!value || typeof value !== 'object') return false
  const { name, area, crop, soil } = value as Partial<Plot>
  return typeof name === 'string' && !!name.trim()
    && typeof crop === 'string' && !!crop.trim()
    && typeof soil === 'string'
    && (area === null || (typeof area === 'number' && Number.isFinite(area) && area > 0))
}

export function parsePlots(serialized: string | null): Plot[] | null {
  if (serialized === null) return null
  try {
    const plots: unknown = JSON.parse(serialized)
    return Array.isArray(plots) && plots.every(isPlot) ? plots : null
  } catch {
    return null
  }
}

export function documentWithPlots(html: string, serialized: string | null) {
  return documentWithSeed(html, seedId, parsePlots(serialized) ?? [])
}

export function loadPlots() {
  return parsePlots(readSeed(seedId, plotStorageKey)) ?? []
}

export async function storePlots(plots: Plot[]) {
  const value = JSON.stringify(plots)
  if (hasHost()) await requestHost('save-plots', value)
  else window.localStorage.setItem(plotStorageKey, value)
}
