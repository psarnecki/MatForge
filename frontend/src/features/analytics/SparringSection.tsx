import { texts } from '../../texts'
import type { SparringDto } from '../../types'
import { FinishColumn } from './FinishColumn'
import type { PeriodKey } from './periods'
import { RecordStrip } from './RecordStrip'

interface SparringSectionProps {
  sparring: SparringDto | null
  error: string | null
  period: PeriodKey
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
        <RecordStrip sparring={sparring} period={period} days={days} />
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
