import type { CompetitionSummaryDto, GoalDto } from '../../types'
import { goalBadge, goalBarWidth, goalNote, goalSubtitle, goalValueText } from './goals'

interface GoalRowProps {
  goal: GoalDto
  competition: CompetitionSummaryDto | undefined
  today: string
  onEdit: (goal: GoalDto) => void
}

// The badge and the bar reflect the state through color, the badge text names it
const rowClass = {
  InProgress: 'goals-row',
  Achieved: 'goals-row goals-row-achieved',
  Expired: 'goals-row goals-row-expired',
}

export function GoalRow({ goal, competition, today, onEdit }: GoalRowProps) {
  const width = goalBarWidth(goal)

  return (
    <li className={rowClass[goal.state]}>
      <div className="goals-info">
        <p className="goals-title">
          <button type="button" className="goals-title-button" onClick={() => onEdit(goal)}>
            {goal.title}
          </button>
        </p>
        <p className="goals-subtitle">{goalSubtitle(goal, competition, today)}</p>
      </div>
      <div className="goals-progress">
        {width === null ? (
          <p className="goals-subtitle">{goalNote(goal)}</p>
        ) : (
          // The value beside the bar gives the same number as text
          <span className="goals-meter" aria-hidden="true">
            <span className="goals-meter-fill" style={{ width: `${width}%` }} />
          </span>
        )}
      </div>
      <p className="goals-value">{goalValueText(goal)}</p>
      <p className="goals-badge">{goalBadge(goal)}</p>
    </li>
  )
}
