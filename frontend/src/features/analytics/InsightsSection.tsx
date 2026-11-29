import { Link } from 'react-router'
import { texts } from '../../texts'
import type { InsightsDto } from '../../types'
import { InsightList } from './InsightList'
import { groupInsights } from './insights'

interface InsightsSectionProps {
  insights: InsightsDto | null
  error: string | null
  // Length of the period, which is also the length of the previous period
  days: number
}

export function InsightsSection({ insights, error, days }: InsightsSectionProps) {
  let content
  if (error) {
    content = (
      <p className="analytics-error" role="alert">
        {error}
      </p>
    )
  } else if (!insights) {
    content = <div className="analytics-skeleton analytics-skeleton-insights" role="status" aria-label={texts.common.loading} />
  } else {
    const groups = groupInsights(insights, days)
    content = (
      <>
        {groups.missing.length > 0 && (
          <ul className="analytics-insights-missing">
            {groups.missing.map((line) => (
              <li key={line.side}>
                {line.text}
                {/* The competition line already says what to do */}
                {line.side === 'training' && (
                  <>
                    {' '}
                    <Link to="/training/new">{texts.dashboard.logTraining}</Link>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
        {/* With too few samples on both sides there is nothing to list */}
        {groups.anyOk && (
          <>
            <div className="analytics-columns">
              <InsightList title={texts.dashboard.strengths} lines={groups.strengths} tone="strength" />
              <InsightList title={texts.dashboard.weaknesses} lines={groups.weaknesses} tone="weakness" />
            </div>
            {(groups.trends.length > 0 || groups.info.length > 0) && (
              <div className="analytics-columns analytics-insights-more">
                {groups.trends.length > 0 && <InsightList title={texts.dashboard.trend} lines={groups.trends} />}
                {groups.info.length > 0 && <InsightList title={texts.dashboard.info} lines={groups.info} />}
              </div>
            )}
          </>
        )}
      </>
    )
  }

  return (
    <section className="analytics-section" aria-labelledby="analytics-insights">
      <h2 id="analytics-insights">{texts.dashboard.insightsTitle}</h2>
      {content}
    </section>
  )
}
