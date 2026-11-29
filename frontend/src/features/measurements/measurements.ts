import { parseIsoDate } from '../../lib/dates.ts'
import { texts } from '../../texts.ts'
import type { MeasurementDto, MeasurementRequest } from '../../types.ts'

export type Measure = 'weightKg' | 'heightCm' | 'bodyFatPercent'

export const measures: Measure[] = ['weightKg', 'heightCm', 'bodyFatPercent']

// The server's limits, used to replace its generic range messages
const ranges: Record<Measure, { min: number; max: number }> = {
  weightKg: { min: 20, max: 300 },
  heightCm: { min: 100, max: 250 },
  bodyFatPercent: { min: 2, max: 60 },
}

// Editable measurement with the values stored as text
export interface MeasurementValues {
  date: string
  weightKg: string
  heightCm: string
  bodyFatPercent: string
}

export function newMeasurementValues(today: string): MeasurementValues {
  return { date: today, weightKg: '', heightCm: '', bodyFatPercent: '' }
}

export function toMeasurementValues(measurement: MeasurementDto): MeasurementValues {
  const text = (value: number | null) => (value === null ? '' : String(value))
  return {
    date: measurement.date,
    weightKg: text(measurement.weightKg),
    heightCm: text(measurement.heightCm),
    bodyFatPercent: text(measurement.bodyFatPercent),
  }
}

export function toMeasurementRequest(values: MeasurementValues): MeasurementRequest {
  return {
    date: values.date || null,
    weightKg: decimalNumber(values.weightKg),
    heightCm: decimalNumber(values.heightCm),
    bodyFatPercent: decimalNumber(values.bodyFatPercent),
  }
}

// Null for empty input and 0 for anything that is not a number, so the server reports it on the field
function decimalNumber(text: string): number | null {
  const trimmed = text.trim()
  if (!trimmed) {
    return null
  }
  const value = Number(trimmed)
  return Number.isFinite(value) ? value : 0
}

const fieldKeys = ['date', ...measures] as const
export type MeasurementFieldKey = (typeof fieldKeys)[number]
export type MeasurementFieldErrors = Partial<Record<MeasurementFieldKey, string>>

// Maps server validation errors to the fields, anything else becomes one message above the buttons
export function readMeasurementErrors(serverErrors: Record<string, string[]>, request: MeasurementRequest) {
  const fields: MeasurementFieldErrors = {}
  let form: string | null = null
  for (const [rawKey, messages] of Object.entries(serverErrors)) {
    // A value the JSON reader cannot convert comes back as "$.field"
    const key = rawKey.replace(/^\$\./, '')
    if (key === 'request') {
      continue
    }
    if (key === 'date' && request.date === null) {
      fields.date = texts.body.dateRequired
    } else if (isMeasure(key) && isOutOfRange(key, request[key])) {
      fields[key] = texts.body.outOfRange[key]
    } else if ((fieldKeys as readonly string[]).includes(key)) {
      fields[key as MeasurementFieldKey] = messages[0]
    } else {
      form = texts.errors.unexpected
    }
  }
  if (form === null && Object.keys(fields).length === 0) {
    form = texts.errors.unexpected
  }
  return { fields, form }
}

function isMeasure(key: string): key is Measure {
  return (measures as string[]).includes(key)
}

function isOutOfRange(measure: Measure, value: number | null): boolean {
  return value !== null && (value < ranges[measure].min || value > ranges[measure].max)
}

// "81.4 kg", or a dash when the entry has no value for this measure
export function measureText(measurement: MeasurementDto, measure: Measure): string {
  const value = measurement[measure]
  return value === null ? texts.body.noValue : texts.body.values[measure](value)
}

// The API lists the oldest entry first, while the list on screen starts with the newest
export function newestFirst(measurements: MeasurementDto[]): MeasurementDto[] {
  return [...measurements].reverse()
}

export interface MeasurementChartPoint {
  // Milliseconds of the local midnight, so the axis spaces the entries by date
  time: number
  date: string
  value: number
}

export interface MeasurementChartAxis {
  domain: [number, number]
  // The first day of each month inside the domain
  ticks: number[]
}

const dayMs = 86400000

// Two weeks of space on both sides keep the end points off the edges and give a single point a range
export function chartAxis(points: MeasurementChartPoint[]): MeasurementChartAxis {
  const times = points.map((point) => point.time)
  const start = new Date(Math.min(...times) - 14 * dayMs)
  const end = Math.max(...times) + 14 * dayMs
  const ticks: number[] = []
  for (let month = new Date(start.getFullYear(), start.getMonth() + 1, 1); month.getTime() <= end; month.setMonth(month.getMonth() + 1)) {
    ticks.push(month.getTime())
  }
  return { domain: [start.getTime(), end], ticks }
}

// Entries without a value for the measure are left out, so the line joins the measured points
export function chartPoints(measurements: MeasurementDto[], measure: Measure): MeasurementChartPoint[] {
  return measurements.flatMap((measurement) => {
    const value = measurement[measure]
    return value === null ? [] : [{ time: parseIsoDate(measurement.date)!.getTime(), date: measurement.date, value }]
  })
}
