import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { WeekDto } from '../../types.ts'
import { toBarRows, weekTickLabel, weeklyAxis } from './chartData.ts'

// Consecutive Monday weeks starting at the given Monday
function weeks(firstMonday: string, count: number): WeekDto[] {
  const start = new Date(`${firstMonday}T12:00:00Z`)
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getTime() + index * 7 * 86_400_000)
    return { weekStart: date.toISOString().slice(0, 10), count: 0, minutes: 0 }
  })
}

describe('weeklyAxis', () => {
  test('up to 26 weeks labels days and leaves the ticks to the chart', () => {
    assert.deepEqual(weeklyAxis(weeks('2026-08-31', 14)), { mode: 'day', ticks: undefined })
    assert.deepEqual(weeklyAxis(weeks('2026-06-01', 26)), { mode: 'day', ticks: undefined })
  })

  test('up to two years labels the first week of each month', () => {
    const axis = weeklyAxis(weeks('2026-01-05', 48))
    assert.equal(axis.mode, 'month')
    assert.deepEqual(axis.ticks?.slice(0, 4), ['2026-01-05', '2026-02-02', '2026-03-02', '2026-04-06'])
    assert.equal(axis.ticks?.length, 11)
  })

  test('longer periods label the first week of each year', () => {
    const axis = weeklyAxis(weeks('2021-12-06', 260))
    assert.equal(axis.mode, 'year')
    assert.deepEqual(axis.ticks, ['2022-01-03', '2023-01-02', '2024-01-01', '2025-01-06', '2026-01-05'])
  })

  test('no weeks gives day labels', () => {
    assert.deepEqual(weeklyAxis([]), { mode: 'day', ticks: undefined })
  })
})

describe('weekTickLabel', () => {
  test('formats by mode', () => {
    assert.equal(weekTickLabel('2026-11-02', 'day'), '2 Nov')
    assert.equal(weekTickLabel('2026-11-02', 'month'), 'Nov 2026')
    assert.equal(weekTickLabel('2026-01-05', 'year'), '2026')
  })
})

describe('toBarRows', () => {
  const items = [
    { id: 7, name: 'North Side BJJ', count: 5, share: 0.625 },
    { id: 8, name: 'Riverside Grappling', count: 2, share: 0.25 },
    { id: null, name: null, count: 1, share: 0.125 },
  ]

  test('keeps the server order and names the club without an id', () => {
    assert.deepEqual(toBarRows(items), [
      { key: '7', label: 'North Side BJJ', count: 5, share: 0.625 },
      { key: '8', label: 'Riverside Grappling', count: 2, share: 0.25 },
      { key: 'null', label: 'Other club', count: 1, share: 0.125 },
    ])
  })

  test('limits the rows when asked', () => {
    assert.deepEqual(
      toBarRows(items, 2).map((row) => row.label),
      ['North Side BJJ', 'Riverside Grappling'],
    )
  })

  test('an empty list stays empty', () => {
    assert.deepEqual(toBarRows([]), [])
  })
})
