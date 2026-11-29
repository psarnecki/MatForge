import { Link, useSearchParams } from 'react-router'
import { useLookups } from '../../api/useLookups'
import { SegmentedControl } from '../../components/SegmentedControl'
import { todayIso } from '../../lib/dates'
import { texts } from '../../texts'
import { CompetitionsSection } from './CompetitionsSection'
import { DashboardFilter } from './DashboardFilter'
import { DashboardSkeleton } from './DashboardSkeleton'
import { InsightsSection } from './InsightsSection'
import { OverviewSection } from './OverviewSection'
import { PeriodSelector } from './PeriodSelector'
import { dashboardSearchParams, readDashboardQuery, type DashboardQuery, type DashboardTab } from './periods'
import { SparringSection } from './SparringSection'
import { useCompetitionAnalytics, useInsights, useOverview, useSparring } from './useAnalytics'

export function DashboardPage() {
  // Period, filter and tab live in the URL, so a refresh or a shared link keeps the view
  const [searchParams, setSearchParams] = useSearchParams()
  const today = todayIso()
  const query = readDashboardQuery(searchParams, today)
  const { lookups, error: lookupsError } = useLookups()
  const overview = useOverview(query)
  const sparring = useSparring(query)
  const competitions = useCompetitionAnalytics(query)
  const insights = useInsights(query)

  // Replacing the history entry keeps Back for leaving the page
  function show(next: DashboardQuery) {
    setSearchParams(dashboardSearchParams(next), { replace: true })
  }

  const error = overview.error ?? lookupsError
  // A period without sessions may still have competitions, so the empty state waits for both
  const noSessions = overview.data?.sessions.count === 0
  const waiting = !overview.data || (noSessions && !competitions.data && !competitions.error)
  const empty = noSessions && competitions.data?.totals.competitions === 0
  const tabs: { value: DashboardTab; label: string }[] = [
    { value: 'overview', label: texts.dashboard.overview },
    { value: 'sparring', label: texts.dashboard.sparring },
    { value: 'competitions', label: texts.dashboard.competitions },
    { value: 'insights', label: texts.dashboard.insightsTitle },
  ]
  // Phone shows one section at a time, larger screens show all of them
  const tabClass = (tab: DashboardTab) => (query.tab === tab ? undefined : 'analytics-tab-hidden')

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
      ) : waiting || !overview.data ? (
        <DashboardSkeleton />
      ) : empty ? (
        <div className="analytics-empty">
          <p>{texts.dashboard.empty}</p>
          <Link to="/training/new" className="button button-primary">
            {texts.dashboard.logTraining}
          </Link>
        </div>
      ) : (
        <>
          <div className="analytics-tabs">
            <SegmentedControl
              label={texts.dashboard.sections}
              hideLabel
              options={tabs}
              value={query.tab}
              onChange={(tab) => show({ ...query, tab })}
            />
          </div>
          <div className={tabClass('overview')}>
            <OverviewSection overview={overview.data} filtered={query.disciplineId !== null} />
          </div>
          <div className={tabClass('sparring')}>
            <SparringSection
              sparring={sparring.data}
              error={sparring.error}
              period={query.period}
              days={overview.data.period.days}
              filtered={query.disciplineId !== null}
            />
          </div>
          <div className={tabClass('competitions')}>
            <CompetitionsSection
              competitions={competitions.data}
              error={competitions.error}
              period={query.period}
              days={overview.data.period.days}
              filtered={query.disciplineId !== null}
            />
          </div>
          <div className={tabClass('insights')}>
            <InsightsSection insights={insights.data} error={insights.error} days={overview.data.period.days} />
          </div>
        </>
      )}
    </div>
  )
}
