import { parseIsoDate, toIsoDate } from '../../lib/dates.ts'
import { texts } from '../../texts.ts'

export type PeriodPreset = 'this-month' | 'last-30-days' | 'last-90-days' | 'this-year' | 'all-time'

export type PeriodKey = PeriodPreset | 'custom'

export type DashboardTab = 'overview' | 'sparring' | 'competitions' | 'insights'

export const periodPresets: PeriodPreset[] = ['this-month', 'last-30-days', 'last-90-days', 'this-year', 'all-time']

export const defaultPeriod: PeriodPreset = 'last-90-days'

const tabs: DashboardTab[] = ['overview', 'sparring', 'competitions', 'insights']

// Null dates mean all time, with the server resolving the range from the earliest data to today
export interface DateRange {
  from: string | null
  to: string | null
}

// Dashboard state kept in the URL, with dates already resolved for the requests
export interface DashboardQuery {
  period: PeriodKey
  from: string | null
  to: string | null
  disciplineId: number | null
  formatId: number | null
  tab: DashboardTab
}

export interface CustomRangeErrors {
  from: string | null
  to: string | null
}

// Same range as the calendar's month picker and the server's period rules
export const firstDate = '2000-01-01'

export function lastDate(today: string): string {
  return `${Number(today.slice(0, 4)) + 1}-12-31`
}

function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso)!
  date.setDate(date.getDate() + days)
  return toIsoDate(date)
}

export function presetRange(preset: PeriodPreset, today: string): DateRange {
  switch (preset) {
    case 'this-month':
      return { from: `${today.slice(0, 7)}-01`, to: today }
    case 'last-30-days':
      return { from: addDays(today, -29), to: today }
    case 'last-90-days':
      return { from: addDays(today, -89), to: today }
    case 'this-year':
      return { from: `${today.slice(0, 4)}-01-01`, to: today }
    case 'all-time':
      return { from: null, to: null }
  }
}

function dateError(value: string, today: string, missing: string): string | null {
  if (!parseIsoDate(value)) {
    return missing
  }
  return value < firstDate || value > lastDate(today) ? texts.dashboard.dateOutOfRange(Number(today.slice(0, 4)) + 1) : null
}

export function customRangeErrors(from: string, to: string, today: string): CustomRangeErrors {
  const fromError = dateError(from, today, texts.dashboard.fromRequired)
  const toError = dateError(to, today, texts.dashboard.toRequired)
  if (!fromError && !toError && to < from) {
    return { from: null, to: texts.dashboard.toBeforeFrom }
  }
  return { from: fromError, to: toError }
}

function readId(value: string | null): number | null {
  return value && /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null
}

// Anything the dashboard cannot show falls back to the default, so a hand-edited link never fails
export function readDashboardQuery(params: URLSearchParams, today: string): DashboardQuery {
  const period = params.get('period') ?? defaultPeriod
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const customErrors = customRangeErrors(from, to, today)
  const disciplineId = readId(params.get('discipline'))
  const filters = {
    disciplineId,
    // A format is offered only after a discipline is chosen
    formatId: disciplineId === null ? null : readId(params.get('format')),
    tab: tabs.find((item) => item === params.get('tab')) ?? 'overview',
  }

  if (period === 'custom' && !customErrors.from && !customErrors.to) {
    return { period, from, to, ...filters }
  }
  const preset = periodPresets.find((item) => item === period) ?? defaultPeriod
  return { period: preset, ...presetRange(preset, today), ...filters }
}

// Leaves out the defaults, so the default view is a plain "/"
export function dashboardSearchParams(query: DashboardQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.period !== defaultPeriod) {
    params.set('period', query.period)
  }
  if (query.period === 'custom' && query.from && query.to) {
    params.set('from', query.from)
    params.set('to', query.to)
  }
  if (query.disciplineId !== null) {
    params.set('discipline', String(query.disciplineId))
  }
  if (query.disciplineId !== null && query.formatId !== null) {
    params.set('format', String(query.formatId))
  }
  if (query.tab !== 'overview') {
    params.set('tab', query.tab)
  }
  return params
}

function queryString(params: URLSearchParams): string {
  const text = params.toString()
  return text ? `?${text}` : ''
}

function periodParams(query: DashboardQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.from && query.to) {
    params.set('from', query.from)
    params.set('to', query.to)
  }
  return params
}

// Overview has no filters
export function overviewQuery(query: DashboardQuery): string {
  return queryString(periodParams(query))
}

export function filterQuery(query: DashboardQuery): string {
  const params = periodParams(query)
  if (query.disciplineId !== null) {
    params.set('disciplineId', String(query.disciplineId))
  }
  if (query.disciplineId !== null && query.formatId !== null) {
    params.set('formatId', String(query.formatId))
  }
  return queryString(params)
}
