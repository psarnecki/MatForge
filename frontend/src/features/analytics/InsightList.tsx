import { texts } from '../../texts'
import type { InsightLine } from './insights'

interface InsightListProps {
  title: string
  lines: InsightLine[]
  tone?: 'strength' | 'weakness'
}

export function InsightList({ title, lines, tone }: InsightListProps) {
  return (
    <div className={tone ? `analytics-insights analytics-insights-${tone}` : 'analytics-insights'}>
      <h3>{title}</h3>
      {lines.length === 0 ? (
        <p className="analytics-insights-empty">{texts.dashboard.nothingStandsOut}</p>
      ) : (
        <ul>
          {lines.map((line) => (
            <li key={line.key}>{line.text}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
