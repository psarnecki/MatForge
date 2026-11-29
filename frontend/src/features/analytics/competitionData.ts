import { texts } from '../../texts.ts'
import type { MethodGroupDto, TimelineItemDto } from '../../types.ts'
import type { BarRow } from './chartData.ts'

export function methodRows(methods: MethodGroupDto[]): BarRow[] {
  return methods.map((item) => ({
    key: item.method,
    label: texts.competitions.methods[item.method],
    count: item.count,
    share: item.share,
  }))
}

// The timeline has no draws, so every fight that is not a win or a loss counts as one
export function timelineDraws(item: TimelineItemDto): number {
  return item.fights - item.wins - item.losses
}

export const timelineLimit = 10

// Newest first (the API returns the oldest first), collapsed to the latest competitions
export function visibleTimeline(timeline: TimelineItemDto[], expanded: boolean): TimelineItemDto[] {
  const newestFirst = [...timeline].reverse()
  return expanded ? newestFirst : newestFirst.slice(0, timelineLimit)
}
