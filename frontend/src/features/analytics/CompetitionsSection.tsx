import { MedalSquare } from '../../components/MedalSquare'
import { texts } from '../../texts'
import type { CompetitionAnalyticsDto } from '../../types'
import { BarList } from './BarList'
import { comparisonText } from './chartData'
import { CompetitionTimeline } from './CompetitionTimeline'
import { methodRows } from './competitionData'
import type { PeriodKey } from './periods'
import { RecordStrip } from './RecordStrip'

interface CompetitionsSectionProps {
  competitions: CompetitionAnalyticsDto | null
  error: string | null
  period: PeriodKey
  days: number
  filtered: boolean
}

export function CompetitionsSection({ competitions, error, period, days, filtered }: CompetitionsSectionProps) {
  let content
  if (error) {
    content = (
      <p className="analytics-error" role="alert">
        {error}
      </p>
    )
  } else if (!competitions) {
    content = <div className="analytics-skeleton analytics-skeleton-record" role="status" aria-label={texts.common.loading} />
  } else if (competitions.totals.competitions === 0) {
    content = (
      <p className="analytics-note">{filtered ? texts.dashboard.noCompetitionsFiltered : texts.dashboard.noCompetitions}</p>
    )
  } else {
    const { totals, methods } = competitions
    const medals = [
      { place: 1, count: totals.gold },
      { place: 2, count: totals.silver },
      { place: 3, count: totals.bronze },
    ]
    content = (
      <>
        {/* Competitions without fights still count in the medals and the timeline */}
        {totals.fights === 0 ? (
          <p className="analytics-note">{texts.dashboard.noFights}</p>
        ) : (
          <RecordStrip
            wins={totals.wins}
            losses={totals.losses}
            draws={totals.draws}
            winRate={totals.winRate}
            sampleText={texts.dashboard.winRateOverFights(totals.fights)}
            comparison={comparisonText(period, competitions.winRateDelta, days, 'fights')}
          />
        )}
        <div className="analytics-totals analytics-medals">
          <div className="analytics-stat">
            <span className="analytics-stat-value">{texts.dashboard.number(totals.competitions)}</span>
            <span className="analytics-stat-label">{texts.dashboard.competitions}</span>
          </div>
          {medals.map((medal) => (
            <div key={medal.place} className="analytics-stat">
              <span className="analytics-stat-value">{texts.dashboard.number(medal.count)}</span>
              <span className="analytics-stat-label place">
                <MedalSquare place={medal.place} />
                {texts.competitions.medals[medal.place]}
              </span>
            </div>
          ))}
        </div>
        {totals.fights > 0 && (
          <div className="analytics-columns analytics-methods">
            <BarList
              title={texts.dashboard.winsByMethod}
              rows={methodRows(methods.wins)}
              tone="win"
              note={methods.wins.length === 0 ? texts.dashboard.noWins : undefined}
            />
            <BarList
              title={texts.dashboard.lossesByMethod}
              rows={methodRows(methods.losses)}
              tone="loss"
              note={methods.losses.length === 0 ? texts.dashboard.noLosses : undefined}
            />
          </div>
        )}
        <h3 className="analytics-subheading">{texts.dashboard.timeline}</h3>
        <CompetitionTimeline timeline={competitions.timeline} />
      </>
    )
  }

  return (
    <section className="analytics-section" aria-labelledby="analytics-competitions">
      <h2 id="analytics-competitions">{texts.dashboard.competitions}</h2>
      {content}
    </section>
  )
}
