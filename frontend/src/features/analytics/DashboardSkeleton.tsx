import { texts } from '../../texts'

  // Static gray blocks matching the section layouts, without animation
  export function DashboardSkeleton() {
  return (
    <div className="analytics-section" role="status" aria-label={texts.common.loading}>
      <div className="analytics-skeleton analytics-skeleton-heading" />
      <div className="analytics-totals">
        <div className="analytics-skeleton analytics-skeleton-stat" />
        <div className="analytics-skeleton analytics-skeleton-stat" />
        <div className="analytics-skeleton analytics-skeleton-stat" />
      </div>
      <div className="analytics-skeleton analytics-skeleton-chart" />
    </div>
  )
}
