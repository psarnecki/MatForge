import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  customRangeErrors,
  dashboardSearchParams,
  filterQuery,
  overviewQuery,
  presetRange,
  readDashboardQuery,
  type DashboardQuery,
} from './periods.ts'

const today = '2026-11-27'

const read = (search: string) => readDashboardQuery(new URLSearchParams(search), today)

const defaultQuery: DashboardQuery = {
  period: 'last-90-days',
  from: '2026-08-30',
  to: today,
  disciplineId: null,
  formatId: null,
  tab: 'overview',
}

describe('presetRange', () => {
  test('this month starts on the 1st', () => {
    assert.deepEqual(presetRange('this-month', today), { from: '2026-11-01', to: today })
    assert.deepEqual(presetRange('this-month', '2026-11-01'), { from: '2026-11-01', to: '2026-11-01' })
  })

  test('last 30 days includes today', () => {
    assert.deepEqual(presetRange('last-30-days', today), { from: '2026-10-29', to: today })
    assert.deepEqual(presetRange('last-30-days', '2026-03-01'), { from: '2026-01-31', to: '2026-03-01' })
    assert.deepEqual(presetRange('last-30-days', '2028-03-01'), { from: '2028-02-01', to: '2028-03-01' })
  })

  test('last 90 days includes today and crosses the clock change', () => {
    assert.deepEqual(presetRange('last-90-days', today), { from: '2026-08-30', to: today })
    assert.deepEqual(presetRange('last-90-days', '2026-01-15'), { from: '2025-10-18', to: '2026-01-15' })
  })

  test('this year starts on 1 January', () => {
    assert.deepEqual(presetRange('this-year', today), { from: '2026-01-01', to: today })
    assert.deepEqual(presetRange('this-year', '2026-01-01'), { from: '2026-01-01', to: '2026-01-01' })
  })

  test('all time sends no dates', () => {
    assert.deepEqual(presetRange('all-time', today), { from: null, to: null })
  })
})

describe('customRangeErrors', () => {
  test('accepts a range inside the limits, including a single day and the last allowed day', () => {
    assert.deepEqual(customRangeErrors('2026-01-01', '2026-03-31', today), { from: null, to: null })
    assert.deepEqual(customRangeErrors('2026-05-05', '2026-05-05', today), { from: null, to: null })
    assert.deepEqual(customRangeErrors('2000-01-01', '2027-12-31', today), { from: null, to: null })
  })

  test('rejects an end date before the start date on the end date', () => {
    assert.deepEqual(customRangeErrors('2026-03-31', '2026-01-01', today), {
      from: null,
      to: "End date can't be before the start date.",
    })
  })

  test('rejects missing and impossible dates', () => {
    assert.deepEqual(customRangeErrors('', '2026-02-30', today), {
      from: 'Choose a start date.',
      to: 'Choose an end date.',
    })
  })

  test('rejects dates outside 2000 to the end of next year', () => {
    const message = 'Choose a date from 1 Jan 2000 to 31 Dec 2027.'
    assert.deepEqual(customRangeErrors('1999-12-31', '2028-01-01', today), { from: message, to: message })
  })
})

describe('readDashboardQuery', () => {
  test('an empty URL is the default view', () => {
    assert.deepEqual(read(''), defaultQuery)
  })

  test('presets resolve their dates', () => {
    assert.deepEqual(read('period=this-year'), { ...defaultQuery, period: 'this-year', from: '2026-01-01' })
    assert.deepEqual(read('period=all-time'), { ...defaultQuery, period: 'all-time', from: null, to: null })
  })

  test('a preset ignores dates in the URL', () => {
    assert.deepEqual(read('period=this-month&from=2020-01-01&to=2020-02-01'), {
      ...defaultQuery,
      period: 'this-month',
      from: '2026-11-01',
    })
  })

  test('a valid custom range is kept', () => {
    assert.deepEqual(read('period=custom&from=2025-01-01&to=2025-06-30'), {
      ...defaultQuery,
      period: 'custom',
      from: '2025-01-01',
      to: '2025-06-30',
    })
  })

  test('an unknown period or an invalid custom range falls back to the default', () => {
    assert.deepEqual(read('period=last-7-days'), defaultQuery)
    assert.deepEqual(read('period=custom&from=2025-06-30&to=2025-01-01'), defaultQuery)
    assert.deepEqual(read('period=custom&from=2025-01-01'), defaultQuery)
    assert.deepEqual(read('period=custom&from=2025-01-01&to=2025-02-30'), defaultQuery)
    assert.deepEqual(read('period=custom&from=1999-01-01&to=2025-01-01'), defaultQuery)
  })

  test('reads the filters and the tab', () => {
    assert.deepEqual(read('discipline=1&format=2&tab=sparring'), {
      ...defaultQuery,
      disciplineId: 1,
      formatId: 2,
      tab: 'sparring',
    })
  })

  test('drops a format without a discipline, invalid ids and an unknown tab', () => {
    assert.deepEqual(read('format=2'), defaultQuery)
    assert.deepEqual(read('discipline=abc&format=1'), defaultQuery)
    assert.deepEqual(read('discipline=0'), defaultQuery)
    assert.deepEqual(read('discipline=-1'), defaultQuery)
    assert.deepEqual(read('discipline=1.5'), defaultQuery)
    assert.deepEqual(read('discipline=1&format=x'), { ...defaultQuery, disciplineId: 1 })
    assert.deepEqual(read('tab=goals'), defaultQuery)
  })

  test('reads the competitions tab', () => {
    assert.deepEqual(read('period=all-time&tab=competitions'), {
      ...defaultQuery,
      period: 'all-time',
      from: null,
      to: null,
      tab: 'competitions',
    })
    assert.equal(dashboardSearchParams(read('period=all-time&tab=competitions')).toString(), 'period=all-time&tab=competitions')
  })

  test('reads the insights tab', () => {
    assert.deepEqual(read('discipline=1&tab=insights'), { ...defaultQuery, disciplineId: 1, tab: 'insights' })
    assert.equal(dashboardSearchParams(read('discipline=1&tab=insights')).toString(), 'discipline=1&tab=insights')
  })
})

describe('dashboardSearchParams', () => {
  test('the default view has no keys', () => {
    assert.equal(dashboardSearchParams(defaultQuery).toString(), '')
  })

  test('writes only the keys that differ from the default', () => {
    const query: DashboardQuery = { ...defaultQuery, period: 'this-year', from: '2026-01-01', disciplineId: 1 }
    assert.equal(dashboardSearchParams(query).toString(), 'period=this-year&discipline=1')
  })

  test('a custom range round-trips through the URL', () => {
    const query: DashboardQuery = {
      period: 'custom',
      from: '2025-01-01',
      to: '2025-06-30',
      disciplineId: 2,
      formatId: 3,
      tab: 'sparring',
    }
    const search = dashboardSearchParams(query).toString()
    assert.equal(search, 'period=custom&from=2025-01-01&to=2025-06-30&discipline=2&format=3&tab=sparring')
    assert.deepEqual(read(search), query)
  })
})

describe('request queries', () => {
  test('overview sends only the period', () => {
    const query: DashboardQuery = { ...defaultQuery, disciplineId: 1, formatId: 2 }
    assert.equal(overviewQuery(query), '?from=2026-08-30&to=2026-11-27')
  })

  test('all time sends no dates', () => {
    const allTime: DashboardQuery = { ...defaultQuery, period: 'all-time', from: null, to: null }
    assert.equal(overviewQuery(allTime), '')
    assert.equal(filterQuery(allTime), '')
    assert.equal(filterQuery({ ...allTime, disciplineId: 4 }), '?disciplineId=4')
  })

  test('filters are added to the period', () => {
    assert.equal(filterQuery(defaultQuery), '?from=2026-08-30&to=2026-11-27')
    assert.equal(
      filterQuery({ ...defaultQuery, disciplineId: 1, formatId: 2 }),
      '?from=2026-08-30&to=2026-11-27&disciplineId=1&formatId=2',
    )
  })
})
