import { Link, useSearchParams } from 'react-router'
import { useLookups } from '../../api/useLookups'
import { todayIso } from '../../lib/dates'
import { texts } from '../../texts'
import { DashboardFilter } from './DashboardFilter'
import { DashboardSkeleton } from './DashboardSkeleton'
import { OverviewTotals } from './OverviewTotals'
import { PeriodSelector } from './PeriodSelector'
import { dashboardSearchParams, readDashboardQuery, type DashboardQuery } from './periods'
import { useOverview } from './useAnalytics'

export function DashboardPage() {
  // Period, filter and tab live in the URL, so a refresh or a shared link keeps the view
  const [searchParams, setSearchParams] = useSearchParams()
  const today = todayIso()
  const query = readDashboardQuery(searchParams, today)
  const { lookups, error: lookupsError } = useLookups()
  const overview = useOverview(query)

  // Replacing the history entry keeps Back for leaving the page
  function show(next: DashboardQuery) {
    setSearchParams(dashboardSearchParams(next), { replace: true })
  }

  const error = overview.error ?? lookupsError

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <h1>{texts.dashboard.title}</h1>
        <div className="analytics-controls">
          <DashboardFilter
            lookups={lookups}
            disciplineId={query.disciplineId}
            formatId={query.formatId}
            onChange={(disciplineId, formatId) => show({ ...query, disciplineId, formatId })}
          />
          <PeriodSelector query={query} today={today} resolved={overview.data?.period ?? null} onChange={show} />
        </div>
      </div>

      {error ? (
        <p className="analytics-error" role="alert">
          {error}
        </p>
      ) : !overview.data ? (
        <DashboardSkeleton />
      ) : overview.data.sessions.count === 0 ? (
        <div className="analytics-empty">
          <p>{texts.dashboard.empty}</p>
          <Link to="/training/new" className="button button-primary">
            {texts.dashboard.logTraining}
          </Link>
        </div>
      ) : (
        <section className="analytics-section" aria-labelledby="analytics-overview">
          <h2 id="analytics-overview">{texts.dashboard.overview}</h2>
          <OverviewTotals overview={overview.data} />
        </section>
      )}
    </div>
  )
}
