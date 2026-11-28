import { parseIsoDate } from '../../lib/dates.ts'
import { texts } from '../../texts.ts'
import type { RoundResult, TrendDto, TrendPointDto, WeekDto } from '../../types.ts'
import type { PeriodKey } from './periods.ts'

export type WeekTickMode = 'day' | 'month' | 'year'

export interface WeeklyAxis {
  mode: WeekTickMode
  // Explicit ticks for long periods, so each month or year is labeled once
  ticks: string[] | undefined
}

export interface BarRow {
  key: string
  label: string
  count: number
  share: number
}

// API list items, where only clubs can have a null id and name
export interface CountItem {
  id: number | null
  name: string | null
  count: number
  share: number
}

export function weeklyAxis(weekly: WeekDto[]): WeeklyAxis {
  if (weekly.length <= 26) {
    return { mode: 'day', ticks: undefined }
  }
  const mode = weekly.length <= 104 ? 'month' : 'year'
  // The first week starting in a month (or in January) carries its label
  const ticks = weekly
    .map((week) => week.weekStart)
    .filter((start) => Number(start.slice(8, 10)) <= 7 && (mode === 'month' || start.slice(5, 7) === '01'))
  return { mode, ticks }
}

export function dateTickLabel(start: string, mode: WeekTickMode): string {
  const date = parseIsoDate(start)!
  if (mode === 'day') {
    return texts.dashboard.dayMonth(date)
  }
  return mode === 'month' ? texts.dashboard.monthYear(date) : String(date.getFullYear())
}

export function toBarRows(items: CountItem[], limit?: number): BarRow[] {
  return items.slice(0, limit).map((item) => ({
    key: String(item.id),
    label: item.name ?? texts.dashboard.otherClub,
    count: item.count,
    share: item.share,
  }))
}

export interface TrendChartPoint {
  start: string
  rounds: number
  wins: number
  losses: number
  draws: number
  // Kept null for a bucket without rounds, so the line has a gap instead of a drop to zero
  winRatePercent: number | null
}

export interface RecordSegment {
  result: RoundResult
  percent: number
}

export function trendAxis(trend: TrendDto): WeeklyAxis {
  if (trend.bucket === 'Week') {
    return { mode: 'day', ticks: undefined }
  }
  if (trend.points.length <= 24) {
    return { mode: 'month', ticks: undefined }
  }
  return { mode: 'year', ticks: trend.points.map((point) => point.start).filter((start) => start.slice(5, 7) === '01') }
}

export function trendChartData(points: TrendPointDto[]): TrendChartPoint[] {
  return points.map((point) => ({
    start: point.start,
    rounds: point.rounds,
    wins: point.wins,
    losses: point.losses,
    draws: point.draws,
    winRatePercent: point.winRate === null ? null : point.winRate * 100,
  }))
}

// Parts of the record bar, without empty ones to avoid double gaps
export function recordSegments(wins: number, losses: number, draws: number): RecordSegment[] {
  const total = wins + losses + draws
  if (total === 0) {
    return []
  }
  const parts: RecordSegment[] = [
    { result: 'Win', percent: (wins / total) * 100 },
    { result: 'Loss', percent: (losses / total) * 100 },
    { result: 'Draw', percent: (draws / total) * 100 },
  ]
  return parts.filter((part) => part.percent > 0)
}

// All time has no previous period, so it has nothing to compare with
export function comparisonText(
  period: PeriodKey,
  winRateDelta: number | null,
  days: number,
  unit: 'rounds' | 'fights',
): string | null {
  if (period === 'all-time') {
    return null
  }
  return winRateDelta === null ? texts.dashboard.noComparison(unit, days) : texts.dashboard.winRateChange(winRateDelta, days)
}
