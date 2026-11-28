import { texts } from '../../texts'
import type { SparringDto } from '../../types'
import { comparisonText, recordSegments } from './chartData'
import type { PeriodKey } from './periods'
import { TrendChart } from './TrendChart'

interface RecordStripProps {
  sparring: SparringDto
  period: PeriodKey
  // Length of the period, which is also the length of the previous period
  days: number
}

export function RecordStrip({ sparring, period, days }: RecordStripProps) {
  const { totals, trend } = sparring
  const comparison = comparisonText(period, trend.winRateDelta, days)

  return (
    <div className="analytics-record">
      <div className="analytics-record-numbers">
        <div className="analytics-record-number analytics-record-wins">
          <b>{texts.dashboard.number(totals.wins)}</b>
          <span>{texts.dashboard.wins}</span>
        </div>
        <div className="analytics-record-number analytics-record-losses">
          <b>{texts.dashboard.number(totals.losses)}</b>
          <span>{texts.dashboard.losses}</span>
        </div>
        <div className="analytics-record-number analytics-record-draws">
          <b>{texts.dashboard.number(totals.draws)}</b>
          <span>{texts.dashboard.draws}</span>
        </div>
        <div className="analytics-record-meta">
          <b>{texts.dashboard.percent(totals.winRate ?? 0)}</b>
          <span>{texts.dashboard.winRateOver(totals.rounds)}</span>
          {comparison && <span>{comparison}</span>}
        </div>
      </div>
      <div className="analytics-record-bar" aria-hidden="true">
        {recordSegments(totals).map((segment) => (
          <span
            key={segment.result}
            className={`analytics-record-${segment.result.toLowerCase()}`}
            style={{ width: `${segment.percent}%` }}
          />
        ))}
      </div>
      <h3 className="analytics-subheading">
        {trend.bucket === 'Week' ? texts.dashboard.winRateByWeek : texts.dashboard.winRateByMonth}
      </h3>
      <TrendChart trend={trend} />
    </div>
  )
}
