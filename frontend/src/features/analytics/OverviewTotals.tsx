import { texts } from '../../texts'
import type { OverviewDto, SessionKind } from '../../types'

export function OverviewTotals({ overview }: { overview: OverviewDto }) {
  const count = (kind: SessionKind) => overview.bySection.find((section) => section.kind === kind)?.count ?? 0

  return (
    <div className="analytics-totals">
      <div className="analytics-stat">
        <span className="analytics-stat-value">{texts.dashboard.number(overview.sessions.count)}</span>
        <span className="analytics-stat-label">{texts.dashboard.sessions}</span>
        {/* The distributions below include grappling sessions only */}
        <span className="analytics-stat-note">{texts.dashboard.sectionSplit(count('Grappling'), count('Other'))}</span>
      </div>
      <div className="analytics-stat">
        <span className="analytics-stat-value">{texts.dashboard.number(overview.sessions.totalMinutes / 60)}</span>
        <span className="analytics-stat-label">{texts.dashboard.hours}</span>
      </div>
      <div className="analytics-stat">
        <span className="analytics-stat-value">{texts.dashboard.number(overview.avgSessionsPerWeek)}</span>
        <span className="analytics-stat-label">{texts.dashboard.perWeek}</span>
      </div>
    </div>
  )
}
