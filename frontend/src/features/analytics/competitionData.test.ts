import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { TimelineItemDto } from '../../types.ts'
import { timelineDraws, visibleTimeline } from './competitionData.ts'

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
})

describe('visibleTimeline', () => {
  // Oldest first, as returned by the API
  const timeline = (count: number): TimelineItemDto[] =>
    Array.from({ length: count }, (_, index) => ({
      competitionId: index + 1,
      date: `2026-01-${String(index + 1).padStart(2, '0')}`,
      name: `Open ${index + 1}`,
      place: null,
      fights: 0,
      wins: 0,
      losses: 0,
    }))
  const ids = (items: TimelineItemDto[]) => items.map((entry) => entry.competitionId)

  test('keeps the latest ten newest first when collapsed', () => {
    assert.deepEqual(ids(visibleTimeline(timeline(25), false)), [25, 24, 23, 22, 21, 20, 19, 18, 17, 16])
  })
})
