import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { MeasurementDto } from '../../types.ts'
import {
  chartPoints,
  readMeasurementErrors,
  toMeasurementRequest,
  valueAxis,
} from './measurements.ts'

const full: MeasurementDto = { id: 1, date: '2026-10-05', weightKg: 81.25, heightCm: 181, bodyFatPercent: 18.5 }
const weightOnly: MeasurementDto = { id: 2, date: '2026-11-02', weightKg: 80.4, heightCm: null, bodyFatPercent: null }
const fatOnly: MeasurementDto = { id: 3, date: '2026-11-30', weightKg: null, heightCm: null, bodyFatPercent: 17.5 }

describe('form values', () => {
  test('the request has numbers and null for empty fields', () => {
    assert.deepEqual(toMeasurementRequest({ date: '2026-11-02', weightKg: ' 80.4 ', heightCm: '', bodyFatPercent: '18' }), {
      date: '2026-11-02',
      weightKg: 80.4,
      heightCm: null,
      bodyFatPercent: 18,
    })
  })
})

describe('readMeasurementErrors', () => {
  const request = { date: '2026-11-02', weightKg: 300.5, heightCm: 99, bodyFatPercent: 18.55 }

  test('values out of range get their own texts, other messages stay as sent', () => {
    const errors = readMeasurementErrors(
      { weightKg: ['generic'], heightCm: ['generic'], bodyFatPercent: ['Use at most 1 decimal.'] },
      request,
    )
    assert.deepEqual(errors, {
      fields: {
        weightKg: 'Enter a weight from 20 to 300 kg.',
        heightCm: 'Enter a height from 100 to 250 cm.',
        bodyFatPercent: 'Use at most 1 decimal.',
      },
      form: null,
    })
  })
})

describe('chartPoints', () => {
  const list = [full, weightOnly, fatOnly]

  test('keeps only the entries with a value for the measure, never as zero', () => {
    assert.deepEqual(chartPoints(list, 'weightKg').map((p) => [p.date, p.value]), [
      ['2026-10-05', 81.25],
      ['2026-11-02', 80.4],
    ])
    assert.deepEqual(chartPoints(list, 'bodyFatPercent').map((p) => p.date), ['2026-10-05', '2026-11-30'])
  })
})

describe('valueAxis', () => {
  test('puts ticks on whole numbers around the values', () => {
    assert.deepEqual(valueAxis([84.6, 81.2, 83.7]), { domain: [81, 85], ticks: [81, 82, 83, 84, 85], decimals: 0 })
  })
})
