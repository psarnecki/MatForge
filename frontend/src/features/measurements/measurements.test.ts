import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { MeasurementDto } from '../../types.ts'
import {
  chartAxis,
  chartPoints,
  measureText,
  newestFirst,
  newMeasurementValues,
  readMeasurementErrors,
  toMeasurementRequest,
  toMeasurementValues,
} from './measurements.ts'

const full: MeasurementDto = { id: 1, date: '2026-10-05', weightKg: 81.25, heightCm: 181, bodyFatPercent: 18.5 }
const weightOnly: MeasurementDto = { id: 2, date: '2026-11-02', weightKg: 80.4, heightCm: null, bodyFatPercent: null }
const fatOnly: MeasurementDto = { id: 3, date: '2026-11-30', weightKg: null, heightCm: null, bodyFatPercent: 17.5 }

describe('form values', () => {
  test('a new measurement starts on the given day without values', () => {
    assert.deepEqual(newMeasurementValues('2026-11-29'), { date: '2026-11-29', weightKg: '', heightCm: '', bodyFatPercent: '' })
  })

  test('a saved measurement becomes text with empty fields for missing values', () => {
    assert.deepEqual(toMeasurementValues(weightOnly), { date: '2026-11-02', weightKg: '80.4', heightCm: '', bodyFatPercent: '' })
  })

  test('the request has numbers and null for empty fields', () => {
    assert.deepEqual(toMeasurementRequest({ date: '2026-11-02', weightKg: ' 80.4 ', heightCm: '', bodyFatPercent: '18' }), {
      date: '2026-11-02',
      weightKg: 80.4,
      heightCm: null,
      bodyFatPercent: 18,
    })
  })

  test('an empty date is sent as null', () => {
    assert.equal(toMeasurementRequest(newMeasurementValues('')).date, null)
  })

  test('text that is not a number is sent as 0, so the server reports it on the field', () => {
    assert.equal(toMeasurementRequest({ ...newMeasurementValues('2026-11-02'), weightKg: '80,4' }).weightKg, 0)
  })

  test('form values and request round-trip a saved measurement', () => {
    const request = toMeasurementRequest(toMeasurementValues(full))
    assert.deepEqual(request, { date: full.date, weightKg: full.weightKg, heightCm: full.heightCm, bodyFatPercent: full.bodyFatPercent })
  })
})

describe('readMeasurementErrors', () => {
  const request = { date: '2026-11-02', weightKg: 300.5, heightCm: 99, bodyFatPercent: 18.55 }

  test('a missing date gets its own text', () => {
    const errors = readMeasurementErrors({ date: ['The Date field is required.'] }, { ...request, date: null })
    assert.deepEqual(errors, { fields: { date: 'Choose a date.' }, form: null })
  })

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

  test('a value at the limit keeps the server message', () => {
    const errors = readMeasurementErrors({ weightKg: ['Use at most 2 decimals.'] }, { ...request, weightKg: 300 })
    assert.deepEqual(errors.fields, { weightKg: 'Use at most 2 decimals.' })
  })

  test('the missing-values message stays on weight', () => {
    const message = 'Enter at least one value: weight, height or body fat.'
    const errors = readMeasurementErrors({ weightKg: [message] }, { date: '2026-11-02', weightKg: null, heightCm: null, bodyFatPercent: null })
    assert.deepEqual(errors, { fields: { weightKg: message }, form: null })
  })

  test('a reader error on a field is shown on that field', () => {
    const errors = readMeasurementErrors({ request: ['required'], '$.date': ['bad'] }, request)
    assert.deepEqual(errors, { fields: { date: 'bad' }, form: null })
  })

  test('an unknown key becomes the unexpected message', () => {
    assert.deepEqual(readMeasurementErrors({ other: ['x'] }, request), { fields: {}, form: 'Something went wrong. Try again.' })
  })

  test('no errors at all become the unexpected message', () => {
    assert.deepEqual(readMeasurementErrors({}, request), { fields: {}, form: 'Something went wrong. Try again.' })
  })
})

describe('measureText', () => {
  test('shows the stored decimals with the unit', () => {
    assert.equal(measureText(full, 'weightKg'), '81.25 kg')
    assert.equal(measureText(full, 'heightCm'), '181 cm')
    assert.equal(measureText(full, 'bodyFatPercent'), '18.5%')
  })

  test('shows a dash for a missing value', () => {
    assert.equal(measureText(weightOnly, 'heightCm'), '-')
  })
})

describe('newestFirst', () => {
  test('reverses the oldest-first list without changing it', () => {
    const list = [full, weightOnly, fatOnly]
    assert.deepEqual(newestFirst(list).map((m) => m.id), [3, 2, 1])
    assert.deepEqual(list.map((m) => m.id), [1, 2, 3])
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

  test('spaces the points by date', () => {
    const [first, second] = chartPoints(list, 'weightKg')
    assert.equal(Math.round((second.time - first.time) / 86400000), 28)
  })

  test('one entry gives one point and no entries give none', () => {
    assert.equal(chartPoints([fatOnly], 'bodyFatPercent').length, 1)
    assert.deepEqual(chartPoints([], 'weightKg'), [])
    assert.deepEqual(chartPoints([weightOnly], 'heightCm'), [])
  })
})

describe('chartAxis', () => {
  const time = (date: string) => new Date(`${date}T00:00:00`).getTime()

  test('adds two weeks on both sides and puts a tick on the first day of each month inside', () => {
    const axis = chartAxis(chartPoints([full, weightOnly], 'weightKg'))
    assert.deepEqual(axis.domain, [time('2026-09-21'), time('2026-11-16')])
    assert.deepEqual(axis.ticks, [time('2026-10-01'), time('2026-11-01')])
  })

  test('gives a single point a four-week range', () => {
    const axis = chartAxis(chartPoints([fatOnly], 'bodyFatPercent'))
    assert.deepEqual(axis.domain, [time('2026-11-16'), time('2026-12-14')])
    assert.deepEqual(axis.ticks, [time('2026-12-01')])
  })
})
