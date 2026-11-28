import type { ReactNode } from 'react'
import { texts } from '../../texts'
import { recordSegments } from './chartData'

interface RecordStripProps {
  wins: number
  losses: number
  draws: number
  winRate: number | null
  // For example "win rate over 120 rounds"
  sampleText: string
  comparison: string | null
  children?: ReactNode
}

export function RecordStrip({ wins, losses, draws, winRate, sampleText, comparison, children }: RecordStripProps) {
  return (
    <div className="analytics-record">
      <div className="analytics-record-numbers">
        <div className="analytics-record-number analytics-record-wins">
          <b>{texts.dashboard.number(wins)}</b>
          <span>{texts.dashboard.wins}</span>
        </div>
        <div className="analytics-record-number analytics-record-losses">
          <b>{texts.dashboard.number(losses)}</b>
          <span>{texts.dashboard.losses}</span>
        </div>
        <div className="analytics-record-number analytics-record-draws">
          <b>{texts.dashboard.number(draws)}</b>
          <span>{texts.dashboard.draws}</span>
        </div>
        <div className="analytics-record-meta">
          <b>{texts.dashboard.percent(winRate ?? 0)}</b>
          <span>{sampleText}</span>
          {comparison && <span>{comparison}</span>}
        </div>
      </div>
      <div className="analytics-record-bar" aria-hidden="true">
        {recordSegments(wins, losses, draws).map((segment) => (
          <span
            key={segment.result}
            className={`analytics-record-${segment.result.toLowerCase()}`}
            style={{ width: `${segment.percent}%` }}
          />
        ))}
      </div>
      {children}
    </div>
  )
}
