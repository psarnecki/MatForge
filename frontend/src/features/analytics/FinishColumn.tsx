import { texts } from '../../texts'
import type { FinishesDto } from '../../types'
import { BarList } from './BarList'
import { toBarRows } from './chartData'

interface FinishColumnProps {
  title: string
  finishes: FinishesDto
  tone: 'win' | 'loss'
}

// Shows only the top finishes, the full lists stay in the response
const topCount = 5

export function FinishColumn({ title, finishes, tone }: FinishColumnProps) {
  return (
    <div className="analytics-finishes">
      <div>
        <h3>{title}</h3>
        <p className="analytics-bar-note">{texts.dashboard.finishCount(finishes.total)}</p>
      </div>
      {finishes.total === 0 ? (
        <p className="analytics-note">{texts.dashboard.noFinishes}</p>
      ) : (
        <>
          <BarList
            title={texts.dashboard.byTechnique}
            rows={toBarRows(finishes.byTechnique, topCount)}
            tone={tone}
            headingLevel={4}
          />
          <BarList
            title={texts.dashboard.byCategory}
            rows={toBarRows(finishes.byCategory, topCount)}
            tone={tone}
            headingLevel={4}
          />
          {/* Shares of positions count only the finishes that have one */}
          <BarList
            title={texts.dashboard.byPosition}
            rows={toBarRows(finishes.byPosition.items, topCount)}
            tone={tone}
            headingLevel={4}
            note={texts.dashboard.positionsRecorded(finishes.byPosition.recorded, finishes.total)}
          />
        </>
      )}
    </div>
  )
}
