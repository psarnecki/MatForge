import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { TimelineItemDto } from '../../types.ts'
import { methodRows, timelineDraws } from './competitionData.ts'

describe('methodRows', () => {
  test('keeps the order and labels each method', () => {
    const rows = methodRows([
      { method: 'Submission', count: 3, share: 0.6 },
      { method: 'Decision', count: 1, share: 0.2 },
      { method: 'Points', count: 1, share: 0.2 },
    ])
    assert.deepEqual(rows, [
      { key: 'Submission', label: 'Submission', count: 3, share: 0.6 },
      { key: 'Decision', label: 'Decision', count: 1, share: 0.2 },
      { key: 'Points', label: 'Points', count: 1, share: 0.2 },
    ])
  })

  test('no fights gives no rows', () => {
    assert.deepEqual(methodRows([]), [])
  })
})

describe('timelineDraws', () => {
  const item = (fights: number, wins: number, losses: number): TimelineItemDto => ({
    competitionId: 7,
    date: '2026-09-12',
    name: 'Warsaw Open',
    place: 2,
    fights,
    wins,
    losses,
  })

  test('counts the fights that are neither wins nor losses', () => {
    assert.equal(timelineDraws(item(4, 2, 1)), 1)
    assert.equal(timelineDraws(item(3, 2, 1)), 0)
  })

  test('a competition without fights has no draws', () => {
    assert.equal(timelineDraws(item(0, 0, 0)), 0)
  })
})
