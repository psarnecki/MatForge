import { texts } from '../../texts'
import type { BarRow } from './chartData'

interface BarListProps {
  title: string
  rows: BarRow[]
  tone?: 'neutral' | 'win' | 'loss'
}

// Plain rows instead of graphical bars, so long names wrap and screen readers can read the numbers as text
export function BarList({ title, rows, tone = 'neutral' }: BarListProps) {
  return (
    <div className="analytics-bar-list">
      <h3>{title}</h3>
      <ul className={`analytics-bars analytics-bars-${tone}`}>
        {rows.map((row) => (
          <li key={row.key} className="analytics-bar-row">
            <span className="analytics-bar-name">{row.label}</span>
            <span className="analytics-bar-track" aria-hidden="true">
              <span className="analytics-bar-fill" style={{ width: `${row.share * 100}%` }} />
            </span>
            <span className="analytics-bar-count">{texts.dashboard.number(row.count)}</span>
            <span className="analytics-bar-share">{texts.dashboard.percent(row.share)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
