import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { GoalDto } from '../../types.ts'
import {
  goalValueText,
  newGoalValues,
  readGoalErrors,
  toGoalRequest,
} from './goals.ts'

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
})

describe('goalValueText', () => {
  test('shows current and target for count and prep goals', () => {
    assert.equal(goalValueText(goal({})), '12 / 20')
    assert.equal(goalValueText(prep({ targetValue: 50, currentValue: 37 })), '37 / 50')
    assert.equal(goalValueText(goal({ currentValue: 1234, targetValue: 10000 })), '1,234 / 10,000')
  })
})

describe('readGoalErrors', () => {
  const request = toGoalRequest({ ...newGoalValues(), title: 'Goal', targetValue: '0' })

  test('puts server messages under their fields', () => {
    const errors = readGoalErrors(
      { startDate: ['Choose a start date.'], competitionId: ['Choose one of your competitions.'] },
      request,
    )
    assert.deepEqual(errors, {
      fields: { startDate: 'Choose a start date.', competitionId: 'Choose one of your competitions.' },
      form: null,
    })
  })
})
