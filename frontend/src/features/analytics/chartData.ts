import { parseIsoDate } from '../../lib/dates.ts'
import { texts } from '../../texts.ts'
import type { WeekDto } from '../../types.ts'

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

export function weekTickLabel(weekStart: string, mode: WeekTickMode): string {
  const date = parseIsoDate(weekStart)!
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
