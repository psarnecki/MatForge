import { parseIsoDate } from '../../lib/dates.ts'
import { texts } from '../../texts.ts'
import type { CompetitionSummaryDto, GoalDto, GoalRequest, GoalType } from '../../types.ts'

export const goalTypes: GoalType[] = ['TrainingCount', 'SparringRoundCount', 'CompetitionPrep', 'Manual']

// Editable goal with numbers and ids stored as text
export interface GoalValues {
  type: GoalType
  title: string
  description: string
  startDate: string
  endDate: string
  targetValue: string
  competitionId: string
  manualProgressPercent: number
  isArchived: boolean
}

// Fields a type sends, the others are sent as null
export interface GoalFields {
  startDate: boolean
  endDate: boolean
  targetValue: boolean
  competitionId: boolean
  manualProgressPercent: boolean
}

export function goalFields(type: GoalType): GoalFields {
  switch (type) {
    case 'TrainingCount':
    case 'SparringRoundCount':
      return { startDate: true, endDate: true, targetValue: true, competitionId: false, manualProgressPercent: false }
    case 'CompetitionPrep':
      return { startDate: true, endDate: false, targetValue: true, competitionId: true, manualProgressPercent: false }
    case 'Manual':
      return { startDate: true, endDate: true, targetValue: false, competitionId: false, manualProgressPercent: true }
  }
}

export function newGoalValues(): GoalValues {
  return {
    type: 'TrainingCount',
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    targetValue: '',
    competitionId: '',
    manualProgressPercent: 0,
    isArchived: false,
  }
}

export function toGoalValues(goal: GoalDto): GoalValues {
  return {
    type: goal.type,
    title: goal.title,
    description: goal.description ?? '',
    startDate: goal.startDate ?? '',
    endDate: goal.endDate ?? '',
    targetValue: goal.targetValue === null ? '' : String(goal.targetValue),
    competitionId: goal.competitionId === null ? '' : String(goal.competitionId),
    manualProgressPercent: goal.manualProgressPercent ?? 0,
    isArchived: goal.isArchived,
  }
}

// Values the type does not use stay in the form while the user switches types, but are not sent
export function toGoalRequest(values: GoalValues): GoalRequest {
  const fields = goalFields(values.type)
  return {
    type: values.type,
    title: values.title.trim(),
    description: values.description.trim() || null,
    startDate: fields.startDate && values.startDate ? values.startDate : null,
    endDate: fields.endDate && values.endDate ? values.endDate : null,
    targetValue: fields.targetValue ? wholeNumber(values.targetValue) : null,
    competitionId: fields.competitionId && values.competitionId ? Number(values.competitionId) : null,
    manualProgressPercent: fields.manualProgressPercent ? values.manualProgressPercent : null,
    isArchived: values.isArchived,
  }
}

// Fields whose server errors are shown under their inputs
const fieldKeys = [
  'type', 'title', 'description', 'startDate', 'endDate', 'targetValue', 'competitionId', 'manualProgressPercent',
] as const
export type GoalFieldKey = (typeof fieldKeys)[number]
export type GoalFieldErrors = Partial<Record<GoalFieldKey, string>>

// Maps server validation errors to the fields, anything else becomes one message above the buttons
export function readGoalErrors(serverErrors: Record<string, string[]>, request: GoalRequest) {
  const fields: GoalFieldErrors = {}
  let form: string | null = null
  for (const [rawKey, messages] of Object.entries(serverErrors)) {
    // A value the JSON reader cannot convert comes back as "$.field"
    const key = rawKey.replace(/^\$\./, '')
    if (key === 'request') {
      continue
    }
    if (key === 'title' && request.title === '') {
      fields.title = texts.goals.titleRequired
    } else if (key === 'targetValue' && request.targetValue !== null) {
      fields.targetValue = texts.goals.targetInvalid
    } else if ((fieldKeys as readonly string[]).includes(key)) {
      fields[key as GoalFieldKey] = messages[0]
    } else {
      form = texts.errors.unexpected
    }
  }
  if (form === null && Object.keys(fields).length === 0) {
    form = texts.errors.unexpected
  }
  return { fields, form }
}

// Competitions in the server's order (newest first) with the date in the label
export function competitionOptions(competitions: CompetitionSummaryDto[]): { value: string; label: string }[] {
  return competitions.map((competition) => ({
    value: String(competition.id),
    label: texts.goals.competitionOption(competition.name, parseIsoDate(competition.date)!),
  }))
}

// "12 / 20", "40%", or the days to the competition for a prep goal without a target
export function goalValueText(goal: GoalDto): string {
  if (goal.type === 'Manual') {
    return texts.goals.percent(goal.manualProgressPercent ?? 0)
  }
  if (goal.targetValue === null) {
    // After the competition the badge says Achieved, so the days are no longer relevant
    return goal.state === 'InProgress' ? texts.goals.days(goal.daysRemaining ?? 0) : ''
  }
  return texts.goals.count(goal.currentValue ?? 0, goal.targetValue)
}

// Shown instead of the bar when a prep goal has no target
export function goalNote(goal: GoalDto): string | null {
  if (goal.progress !== null || goal.startDate === null) {
    return null
  }
  return texts.goals.sessionsSince(goal.currentValue ?? 0, texts.goals.dayMonth(parseIsoDate(goal.startDate)!))
}

// Width of the bar in percent with one decimal, null when there is no bar
export function goalBarWidth(goal: GoalDto): number | null {
  return goal.progress === null ? null : Math.round(goal.progress * 1000) / 10
}

export function goalBadge(goal: GoalDto): string {
  if (goal.state === 'Achieved') {
    return texts.goals.achieved
  }
  if (goal.state === 'Expired') {
    return texts.goals.expired
  }
  if (goal.type === 'CompetitionPrep' && goal.targetValue === null) {
    return texts.goals.countdown
  }
  return goal.daysRemaining === null ? texts.goals.noEndDate : texts.goals.daysLeft(goal.daysRemaining)
}

// The type with its period or competition, with the year only outside the current year
export function goalSubtitle(goal: GoalDto, competition: CompetitionSummaryDto | undefined, today: string): string {
  const goals = texts.goals
  const type = goals.types[goal.type]
  const todayYear = parseIsoDate(today)!.getFullYear()
  const start = parseIsoDate(goal.startDate)
  const end = parseIsoDate(goal.endDate)

  if (goal.type === 'CompetitionPrep') {
    return competition ? goals.subtitle(type, `${competition.name}, ${dayText(parseIsoDate(competition.date)!, todayYear)}`) : type
  }
  if (start && end) {
    return goals.subtitle(type, periodText(start, end, todayYear))
  }
  if (start) {
    return goals.subtitle(type, goals.from(dayText(start, todayYear)))
  }
  if (end) {
    return goals.subtitle(type, goals.until(dayText(end, todayYear)))
  }
  return type
}

function dayText(date: Date, todayYear: number): string {
  return date.getFullYear() === todayYear ? texts.goals.dayMonth(date) : texts.goals.dayMonthYear(date)
}

// "1-31 Oct", "1 Oct-31 Dec", "1 Dec 2026-31 Jan 2027"
function periodText(start: Date, end: Date, todayYear: number): string {
  const goals = texts.goals
  if (start.getFullYear() !== end.getFullYear()) {
    return goals.range(goals.dayMonthYear(start), goals.dayMonthYear(end))
  }
  const sameDay = start.getTime() === end.getTime()
  const range = sameDay
    ? goals.dayMonth(start)
    : start.getMonth() === end.getMonth()
      ? goals.range(String(start.getDate()), goals.dayMonth(end))
      : goals.range(goals.dayMonth(start), goals.dayMonth(end))
  return start.getFullYear() === todayYear ? range : goals.withYear(range, start.getFullYear())
}

// Null for empty input and 0 for anything that is not a whole number, so the server reports it on the field
function wholeNumber(text: string): number | null {
  const trimmed = text.trim()
  if (!trimmed) {
    return null
  }
  const value = Number(trimmed)
  return Number.isInteger(value) ? value : 0
}
