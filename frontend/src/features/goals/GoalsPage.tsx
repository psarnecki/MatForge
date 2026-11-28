import { useState } from 'react'
import { Button } from '../../components/Button'
import { todayIso } from '../../lib/dates'
import { texts } from '../../texts'
import type { CompetitionSummaryDto, GoalDto } from '../../types'
import { GoalRow } from './GoalRow'
import { useGoals } from './useGoals'

// Active goals in the server's order, archived goals behind a toggle
export function GoalsPage() {
  const [showArchived, setShowArchived] = useState(false)
  const { result, error } = useGoals(showArchived)
  const today = todayIso()

  const active = result?.goals.filter((goal) => !goal.isArchived) ?? []
  const archived = result?.goals.filter((goal) => goal.isArchived) ?? []
  const rows = (goals: GoalDto[], competitions: CompetitionSummaryDto[]) => (
    <ul className="goals-list">
      {goals.map((goal) => (
        <GoalRow
          key={goal.id}
          goal={goal}
          competition={competitions.find((item) => item.id === goal.competitionId)}
          today={today}
        />
      ))}
    </ul>
  )

  return (
    <div className="goals-page">
      <h1>{texts.goals.title}</h1>
      <div className="goals-actions">
        <Button disabled>{texts.goals.newGoal}</Button>
      </div>
      <div className="goals-content">
        {error ? (
          <p className="goals-error" role="alert">
            {error}
          </p>
        ) : !result ? (
          <p className="goals-muted">{texts.common.loading}</p>
        ) : (
          <>
            {active.length === 0 ? <p className="goals-muted">{texts.goals.empty}</p> : rows(active, result.competitions)}
            <button
              type="button"
              className="goals-toggle"
              aria-expanded={showArchived}
              onClick={() => setShowArchived((current) => !current)}
            >
              {showArchived ? texts.goals.hideArchived : texts.goals.showArchived}
            </button>
            {showArchived && result.includeArchived && (
              <section className="goals-archived">
                <h2>{texts.goals.archivedTitle}</h2>
                {archived.length === 0 ? (
                  <p className="goals-muted">{texts.goals.noArchived}</p>
                ) : (
                  rows(archived, result.competitions)
                )}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
