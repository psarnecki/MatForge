import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { CompetitionSummaryDto, GoalDto } from '../../types.ts'
import {
  goalBadge,
  goalBarWidth,
  goalFields,
  goalNote,
  goalSubtitle,
  goalValueText,
  newGoalValues,
  toGoalRequest,
  toGoalValues,
} from './goals.ts'

const today = '2026-11-28'

function goal(fields: Partial<GoalDto>): GoalDto {
  return {
    id: 1,
    type: 'TrainingCount',
    title: '20 trainings in October',
    description: null,
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    targetValue: 20,
    competitionId: null,
    manualProgressPercent: null,
    isArchived: false,
    currentValue: 12,
    progress: 0.6,
    state: 'InProgress',
    daysRemaining: 14,
    ...fields,
  }
}

const prep = (fields: Partial<GoalDto>) =>
  goal({
    type: 'CompetitionPrep',
    title: 'Prepare for Poznan',
    startDate: '2026-10-31',
    endDate: null,
    competitionId: 7,
    currentValue: 18,
    daysRemaining: 28,
    ...fields,
  })

const manual = (fields: Partial<GoalDto>) =>
  goal({
    type: 'Manual',
    title: 'Learn the knee cut',
    startDate: null,
    endDate: null,
    targetValue: null,
    manualProgressPercent: 40,
    currentValue: null,
    progress: 0.4,
    daysRemaining: null,
    ...fields,
  })

const competition: CompetitionSummaryDto = {
  id: 7,
  name: 'Poznań No-Gi Open',
  date: '2026-12-26',
  location: 'Poznań',
  disciplineId: 1,
  formatId: 2,
  ageCategory: null,
  skillLevel: null,
  weightCategory: null,
  place: null,
  resultNote: null,
  fightsCount: 0,
  wins: 0,
  losses: 0,
  draws: 0,
}

describe('toGoalRequest', () => {
  const values = {
    ...newGoalValues(),
    title: '  20 trainings  ',
    description: ' ',
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    targetValue: '20',
    competitionId: '7',
    manualProgressPercent: 40,
  }

  test('a count goal sends its period and target only', () => {
    assert.deepEqual(toGoalRequest({ ...values, type: 'SparringRoundCount' }), {
      type: 'SparringRoundCount',
      title: '20 trainings',
      description: null,
      startDate: '2026-10-01',
      endDate: '2026-10-31',
      targetValue: 20,
      competitionId: null,
      manualProgressPercent: null,
      isArchived: false,
    })
  })

  test('a prep goal sends its start, competition and target but no end date', () => {
    const request = toGoalRequest({ ...values, type: 'CompetitionPrep' })
    assert.equal(request.startDate, '2026-10-01')
    assert.equal(request.endDate, null)
    assert.equal(request.competitionId, 7)
    assert.equal(request.targetValue, 20)
    assert.equal(request.manualProgressPercent, null)
  })

  test('a prep goal without a target sends null', () => {
    assert.equal(toGoalRequest({ ...values, type: 'CompetitionPrep', targetValue: '' }).targetValue, null)
  })

  test('a manual goal sends its percent and dates but no target or competition', () => {
    const request = toGoalRequest({ ...values, type: 'Manual', isArchived: true })
    assert.equal(request.manualProgressPercent, 40)
    assert.equal(request.startDate, '2026-10-01')
    assert.equal(request.endDate, '2026-10-31')
    assert.equal(request.targetValue, null)
    assert.equal(request.competitionId, null)
    assert.equal(request.isArchived, true)
  })

  test('empty dates and ids are sent as null', () => {
    const request = toGoalRequest({ ...values, type: 'TrainingCount', startDate: '', endDate: '', targetValue: '' })
    assert.equal(request.startDate, null)
    assert.equal(request.endDate, null)
    assert.equal(request.targetValue, null)
  })

  test('a target that is not a whole number is sent as 0 so the server reports it', () => {
    assert.equal(toGoalRequest({ ...values, targetValue: '2.5' }).targetValue, 0)
    assert.equal(toGoalRequest({ ...values, targetValue: 'abc' }).targetValue, 0)
    assert.equal(toGoalRequest({ ...values, targetValue: ' 15 ' }).targetValue, 15)
  })
})

describe('goalFields', () => {
  test('lists the fields of each type', () => {
    assert.deepEqual(goalFields('TrainingCount'), goalFields('SparringRoundCount'))
    assert.equal(goalFields('CompetitionPrep').endDate, false)
    assert.equal(goalFields('Manual').targetValue, false)
    assert.equal(goalFields('Manual').manualProgressPercent, true)
  })
})

describe('toGoalValues', () => {
  test('turns nulls into empty text and keeps the archive flag', () => {
    assert.deepEqual(toGoalValues(prep({ targetValue: null, isArchived: true, description: 'Peak in December' })), {
      type: 'CompetitionPrep',
      title: 'Prepare for Poznan',
      description: 'Peak in December',
      startDate: '2026-10-31',
      endDate: '',
      targetValue: '',
      competitionId: '7',
      manualProgressPercent: 0,
      isArchived: true,
    })
  })

  test('round trips a manual goal to the same request', () => {
    const dto = manual({ endDate: '2026-12-31', manualProgressPercent: 55 })
    const request = toGoalRequest(toGoalValues(dto))
    assert.equal(request.manualProgressPercent, 55)
    assert.equal(request.endDate, '2026-12-31')
  })
})

describe('goalValueText', () => {
  test('shows current and target for count and prep goals', () => {
    assert.equal(goalValueText(goal({})), '12 / 20')
    assert.equal(goalValueText(prep({ targetValue: 50, currentValue: 37 })), '37 / 50')
    assert.equal(goalValueText(goal({ currentValue: 1234, targetValue: 10000 })), '1,234 / 10,000')
  })

  test('shows the percent of a manual goal', () => {
    assert.equal(goalValueText(manual({})), '40%')
    assert.equal(goalValueText(manual({ manualProgressPercent: 0 })), '0%')
  })

  test('shows the days to the competition for a prep goal without a target', () => {
    assert.equal(goalValueText(prep({ targetValue: null, progress: null })), '28 days')
    assert.equal(goalValueText(prep({ targetValue: null, progress: null, daysRemaining: 1 })), '1 day')
  })
})

describe('goalNote', () => {
  test('counts the sessions since the start of a prep goal without a target', () => {
    assert.equal(goalNote(prep({ targetValue: null, progress: null })), '18 sessions since 31 Oct')
    assert.equal(goalNote(prep({ targetValue: null, progress: null, currentValue: 1 })), '1 session since 31 Oct')
  })

  test('is empty when the goal has a bar', () => {
    assert.equal(goalNote(prep({ targetValue: 50, progress: 0.36 })), null)
    assert.equal(goalNote(goal({})), null)
  })
})

describe('goalBarWidth', () => {
  test('turns the share into a percent with one decimal', () => {
    assert.equal(goalBarWidth(goal({})), 60)
    assert.equal(goalBarWidth(goal({ progress: 0.29 })), 29)
    assert.equal(goalBarWidth(goal({ progress: 0.6667 })), 66.7)
    assert.equal(goalBarWidth(goal({ progress: 1 })), 100)
    assert.equal(goalBarWidth(manual({ progress: 0 })), 0)
  })

  test('is null for a prep goal without a target', () => {
    assert.equal(goalBarWidth(prep({ targetValue: null, progress: null })), null)
  })
})

describe('goalBadge', () => {
  test('names a finished state', () => {
    assert.equal(goalBadge(goal({ state: 'Achieved', daysRemaining: 3 })), 'Achieved')
    assert.equal(goalBadge(goal({ state: 'Expired', daysRemaining: 0 })), 'Expired')
  })

  test('counts the days left of a goal in progress', () => {
    assert.equal(goalBadge(goal({ daysRemaining: 14 })), '14 days left')
    assert.equal(goalBadge(goal({ daysRemaining: 1 })), '1 day left')
    assert.equal(goalBadge(goal({ daysRemaining: 0 })), 'Last day')
    assert.equal(goalBadge(prep({ targetValue: 50 })), '28 days left')
  })

  test('says no end date or countdown when there is no day count to show', () => {
    assert.equal(goalBadge(manual({})), 'No end date')
    assert.equal(goalBadge(prep({ targetValue: null, progress: null })), 'Countdown')
  })
})

describe('goalSubtitle', () => {
  test('names the type and the period', () => {
    assert.equal(goalSubtitle(goal({}), undefined, today), 'Training count, 1-31 Oct')
    assert.equal(
      goalSubtitle(goal({ type: 'SparringRoundCount', endDate: '2026-12-31' }), undefined, today),
      'Sparring rounds, 1 Oct-31 Dec',
    )
    assert.equal(goalSubtitle(goal({ endDate: '2026-10-01' }), undefined, today), 'Training count, 1 Oct')
  })

  test('adds the year outside the current year', () => {
    assert.equal(
      goalSubtitle(goal({ startDate: '2025-09-01', endDate: '2025-09-30' }), undefined, today),
      'Training count, 1-30 Sep 2025',
    )
    assert.equal(
      goalSubtitle(goal({ startDate: '2026-12-01', endDate: '2027-01-31' }), undefined, today),
      'Training count, 1 Dec 2026-31 Jan 2027',
    )
  })

  test('names the competition of a prep goal', () => {
    assert.equal(goalSubtitle(prep({}), competition, today), 'Competition prep, Poznań No-Gi Open, 26 Dec')
    assert.equal(
      goalSubtitle(prep({}), { ...competition, date: '2027-02-06' }, today),
      'Competition prep, Poznań No-Gi Open, 6 Feb 2027',
    )
    assert.equal(goalSubtitle(prep({}), undefined, today), 'Competition prep')
  })

  test('shows the dates a manual goal has', () => {
    assert.equal(goalSubtitle(manual({}), undefined, today), 'Manual goal')
    assert.equal(goalSubtitle(manual({ endDate: '2026-12-31' }), undefined, today), 'Manual goal, until 31 Dec')
    assert.equal(goalSubtitle(manual({ startDate: '2026-11-02' }), undefined, today), 'Manual goal, from 2 Nov')
    assert.equal(
      goalSubtitle(manual({ startDate: '2026-11-02', endDate: '2026-12-31' }), undefined, today),
      'Manual goal, 2 Nov-31 Dec',
    )
  })
})
