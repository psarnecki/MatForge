import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { TimelineItemDto } from '../../types.ts'
import { methodRows, timelineDraws, visibleTimeline } from './competitionData.ts'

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

  test('keeps the latest ten oldest first when collapsed', () => {
    assert.deepEqual(ids(visibleTimeline(timeline(25), false)), [16, 17, 18, 19, 20, 21, 22, 23, 24, 25])
  })

  test('shows every competition when expanded', () => {
    assert.equal(visibleTimeline(timeline(25), true).length, 25)
  })

  test('shows a short timeline whole', () => {
    assert.deepEqual(ids(visibleTimeline(timeline(10), false)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    assert.deepEqual(ids(visibleTimeline(timeline(3), false)), [1, 2, 3])
  })
})
