import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { texts } from '../../texts.ts'
import type { TrendBucket, TrendDto, TrendPointDto, WeekDto } from '../../types.ts'
import { comparisonText, dateTickLabel, recordSegments, toBarRows, trendAxis, trendChartData, weeklyAxis } from './chartData.ts'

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

describe('dateTickLabel', () => {
  test('formats by mode', () => {
    assert.equal(dateTickLabel('2026-11-02', 'day'), '2 Nov')
    assert.equal(dateTickLabel('2026-11-02', 'month'), 'Nov 2026')
    assert.equal(dateTickLabel('2026-01-05', 'year'), '2026')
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

function point(start: string, rounds: number, wins: number, winRate: number | null): TrendPointDto {
  return { start, rounds, wins, losses: rounds - wins, draws: 0, winRate }
}

function trend(bucket: TrendBucket, points: TrendPointDto[]): TrendDto {
  return { bucket, points, previous: { rounds: 0, winRate: null }, winRateDelta: null }
}

// First day of each month from the given month on
function months(first: string, count: number): TrendPointDto[] {
  const year = Number(first.slice(0, 4))
  const month = Number(first.slice(5, 7)) - 1
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(Date.UTC(year, month + index, 1))
    return point(date.toISOString().slice(0, 10), 0, 0, null)
  })
}

describe('trendChartData', () => {
  test('keeps a bucket without rounds as null, not zero', () => {
    const data = trendChartData([
      point('2026-11-02', 4, 2, 0.5),
      point('2026-11-09', 0, 0, null),
      point('2026-11-16', 3, 0, 0),
    ])
    assert.deepEqual(
      data.map((item) => item.winRatePercent),
      [50, null, 0],
    )
    assert.deepEqual(data[0], { start: '2026-11-02', rounds: 4, wins: 2, losses: 2, draws: 0, winRatePercent: 50 })
  })
})

describe('trendAxis', () => {
  test('weeks and up to 24 months leave the ticks to the chart', () => {
    assert.deepEqual(trendAxis(trend('Week', [point('2026-11-02', 1, 1, 1)])), { mode: 'day', ticks: undefined })
    assert.deepEqual(trendAxis(trend('Month', months('2025-12-01', 24))), { mode: 'month', ticks: undefined })
  })

  test('more months label each January once', () => {
    assert.deepEqual(trendAxis(trend('Month', months('2021-12-01', 60))), {
      mode: 'year',
      ticks: ['2022-01-01', '2023-01-01', '2024-01-01', '2025-01-01', '2026-01-01'],
    })
  })
})

describe('recordSegments', () => {
  test('splits the record into parts that add up to 100', () => {
    const parts = recordSegments(42, 27, 9)
    assert.deepEqual(
      parts.map((part) => part.result),
      ['Win', 'Loss', 'Draw'],
    )
    assert.ok(Math.abs(parts.reduce((sum, part) => sum + part.percent, 0) - 100) < 1e-9)
  })

  test('leaves out empty parts', () => {
    assert.deepEqual(recordSegments(0, 0, 3), [{ result: 'Draw', percent: 100 }])
    assert.deepEqual(recordSegments(0, 0, 0), [])
  })
})

describe('percent', () => {
  test('rounds midpoints half away from zero, like the API', () => {
    assert.equal(texts.dashboard.percent(0.4205), '42.1%')
    assert.equal(texts.dashboard.percent(0.0315), '3.2%')
    assert.equal(texts.dashboard.percent(0.1235), '12.4%')
  })

  test('shows zero with one decimal and a whole share as 100%', () => {
    assert.equal(texts.dashboard.percent(0), '0.0%')
    assert.equal(texts.dashboard.percent(1), '100%')
    assert.equal(texts.dashboard.percent(0.9995), '100%')
    assert.equal(texts.dashboard.percent(0.9994), '99.9%')
  })

  test('the trend tooltip rounds the same way after the chart scale', () => {
    assert.equal(texts.dashboard.winRatePercent((0.4205 * 100) / 100), '42.1% win rate')
    assert.equal(texts.dashboard.winRatePercent((0.0315 * 100) / 100), '3.2% win rate')
  })
})

describe('winRateChange', () => {
  test('shows the change in points with its sign', () => {
    assert.equal(texts.dashboard.winRateChange(0.2334, 90), '+23.3 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(-0.05, 30), '-5.0 points vs the previous 30 days')
    assert.equal(texts.dashboard.winRateChange(-0.0004, 1817), '0.0 points vs the previous 1,817 days')
  })

  test('rounds midpoints half away from zero, like the API', () => {
    assert.equal(texts.dashboard.winRateChange(0.4205, 90), '+42.1 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(0.0315, 90), '+3.2 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(-0.0315, 90), '-3.2 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(-0.1235, 90), '-12.4 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(-0.0005, 90), '-0.1 points vs the previous 90 days')
  })

  test('shows no change and a full change', () => {
    assert.equal(texts.dashboard.winRateChange(0, 90), '0.0 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(1, 90), '+100.0 points vs the previous 90 days')
    assert.equal(texts.dashboard.winRateChange(-1, 90), '-100.0 points vs the previous 90 days')
  })
})

describe('comparisonText', () => {
  test('shows the change or says there are too few rounds', () => {
    assert.equal(comparisonText('last-90-days', 0.2334, 90, 'rounds'), '+23.3 points vs the previous 90 days')
    assert.equal(comparisonText('custom', null, 45, 'rounds'), 'Not enough rounds to compare with the previous 45 days.')
  })

  test('says there are too few fights for competitions', () => {
    assert.equal(comparisonText('this-year', -0.25, 332, 'fights'), '-25.0 points vs the previous 332 days')
    assert.equal(comparisonText('last-30-days', null, 30, 'fights'), 'Not enough fights to compare with the previous 30 days.')
  })

  test('all time has no comparison', () => {
    assert.equal(comparisonText('all-time', null, 1819, 'rounds'), null)
    assert.equal(comparisonText('all-time', 0.1, 1819, 'fights'), null)
  })
})
