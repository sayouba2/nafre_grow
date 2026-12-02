import thresholds from './config/crop-thresholds.json'

// One classifier for the whole app: the sensor cards, the alert banner and the
// voice report all read the result of `classifyField`, so they always agree.

export type Level = 'low' | 'good' | 'high'
export type Variable = 'moisture' | 'temperature'
export type FieldLevels = Record<Variable, Level>
export type Readings = Record<Variable, number>

type Range = { min: number; max: number; checkTooWet?: boolean }
type CropThresholds = { label: string; moisture: Range; temperature: Range }

const crops = thresholds.crops as Record<string, CropThresholds>
const hysteresis = thresholds.hysteresis as Record<Variable, number>

// Crop names offered when creating a field, in the order of the config file.
export const supportedCrops = Object.values(crops).map((crop) => crop.label)

function normalize(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
}

// Fields store the crop label ("Maïs"); the config is keyed by id ("mais").
export function cropThresholds(crop: string | undefined): CropThresholds | null {
  if (!crop) return null
  const key = normalize(crop)
  return crops[key] ?? Object.values(crops).find((entry) => normalize(entry.label) === key) ?? null
}

// Hysteresis: crossing a limit switches the level at once, but going back to
// "good" needs the value to come back past the limit by the configured margin.
// Example, moisture min 20 and margin 2: 19.9 → low, then low until 22.
function classify(value: number, range: Range, margin: number, previous: Level | undefined): Level {
  const checkHigh = range.checkTooWet !== false
  if (value < range.min) return 'low'
  if (checkHigh && value > range.max) return 'high'
  if (previous === 'low' && value < range.min + margin) return 'low'
  if (previous === 'high' && checkHigh && value > range.max - margin) return 'high'
  return 'good'
}

export function classifyField(readings: Readings, crop: CropThresholds, previous: FieldLevels | null): FieldLevels {
  return {
    moisture: classify(readings.moisture, crop.moisture, hysteresis.moisture, previous?.moisture),
    temperature: classify(readings.temperature, crop.temperature, hysteresis.temperature, previous?.temperature),
  }
}

// ─── Voice report ────────────────────────────────────────────────────────────
// Clip ids match assets/audio/index.js in the Expo app.

export type ReportClip =
  | 'opening' | 'all_good' | 'closing'
  | 'humidity_low' | 'humidity_good' | 'humidity_high'
  | 'temperature_low' | 'temperature_good' | 'temperature_high'

export const reportClips: readonly ReportClip[] = [
  'opening', 'all_good', 'closing',
  'humidity_low', 'humidity_good', 'humidity_high',
  'temperature_low', 'temperature_good', 'temperature_high',
]

// Opening, then problems (humidity before temperature: watering is what the
// farmer can act on today), then the good ones, or a single "all good", then closing.
export function buildReport(levels: FieldLevels): ReportClip[] {
  const order = [
    ['humidity', levels.moisture],
    ['temperature', levels.temperature],
  ] as const
  const problems = order.filter(([, level]) => level !== 'good')
  const middle = problems.length === 0
    ? ['all_good' as const]
    : [...problems, ...order.filter(([, level]) => level === 'good')].map(([name, level]) => `${name}_${level}` as ReportClip)
  return ['opening', ...middle, 'closing']
}

// Same sentences as the recordings, so the screen says what the voice says.
export const levelMessages: Record<Variable, Record<Exclude<Level, 'good'>, string>> = {
  moisture: {
    low: 'La terre est trop sèche. Arrosez aujourd’hui, tôt le matin ou le soir.',
    high: 'La terre est trop mouillée. N’arrosez pas pour le moment.',
  },
  temperature: {
    low: 'Il fait frais. Les plantes vont pousser plus lentement.',
    high: 'Il fait très chaud. Couvrez le sol avec de la paille et arrosez plutôt le soir.',
  },
}

export const levelLabels: Record<Level, string> = { low: 'Faible', good: 'Bon', high: 'Élevé' }
