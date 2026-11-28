import { texts } from '../../texts'
import type { SparringDto } from '../../types'
import { comparisonText } from './chartData'
import { FinishColumn } from './FinishColumn'
import type { PeriodKey } from './periods'
import { RecordStrip } from './RecordStrip'
import { TrendChart } from './TrendChart'

interface SparringSectionProps {
  sparring: SparringDto | null
  error: string | null
  period: PeriodKey
  // Length of the period, which is also the length of the previous period
  days: number
  filtered: boolean
}

export function SparringSection({ sparring, error, period, days, filtered }: SparringSectionProps) {
  let content
  if (error) {
    content = (
      <p className="analytics-error" role="alert">
        {error}
      </p>
    )
  } else if (!sparring) {
    content = <div className="analytics-skeleton analytics-skeleton-record" role="status" aria-label={texts.common.loading} />
  } else if (sparring.totals.rounds === 0) {
    content = <p className="analytics-note">{filtered ? texts.dashboard.noRoundsFiltered : texts.dashboard.noRounds}</p>
  } else {
    content = (
      <>
        <RecordStrip
          wins={sparring.totals.wins}
          losses={sparring.totals.losses}
          draws={sparring.totals.draws}
          winRate={sparring.totals.winRate}
          sampleText={texts.dashboard.winRateOver(sparring.totals.rounds)}
          comparison={comparisonText(period, sparring.trend.winRateDelta, days, 'rounds')}
        >
          <h3 className="analytics-subheading">
            {sparring.trend.bucket === 'Week' ? texts.dashboard.winRateByWeek : texts.dashboard.winRateByMonth}
          </h3>
          <TrendChart trend={sparring.trend} />
        </RecordStrip>
        <div className="analytics-columns analytics-finish-grid">
          <FinishColumn title={texts.dashboard.finishesFor} finishes={sparring.finishesFor} tone="win" />
          <FinishColumn title={texts.dashboard.finishesAgainst} finishes={sparring.finishesAgainst} tone="loss" />
        </div>
      </>
    )
  }

  return (
    <section className="analytics-section" aria-labelledby="analytics-sparring">
      <h2 id="analytics-sparring">{texts.dashboard.sparring}</h2>
      {content}
    </section>
  )
}
