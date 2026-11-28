import { useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/useToast'
import { todayIso } from '../../lib/dates'
import { texts } from '../../texts'
import type { CompetitionSummaryDto, GoalDto } from '../../types'
import { DeleteGoalForm } from './DeleteGoalForm'
import { GoalForm } from './GoalForm'
import { GoalRow } from './GoalRow'
import { newGoalValues, toGoalValues } from './goals'
import { useGoals } from './useGoals'

// Delete replaces the edit form in the same dialog
type DialogState = { mode: 'create' } | { mode: 'edit'; goal: GoalDto } | { mode: 'delete'; goal: GoalDto } | null

const dialogTitles = {
  create: texts.goals.newGoalTitle,
  edit: texts.goals.editGoalTitle,
  delete: texts.goals.deleteGoalTitle,
}

// Active goals in the server's order, archived goals behind a toggle
export function GoalsPage() {
  const [showArchived, setShowArchived] = useState(false)
  const [dialog, setDialog] = useState<DialogState>(null)
  const { result, error, reload } = useGoals(showArchived)
  const showToast = useToast()
  const today = todayIso()

  const active = result?.goals.filter((goal) => !goal.isArchived) ?? []
  const archived = result?.goals.filter((goal) => goal.isArchived) ?? []
  const competitions = result?.competitions ?? []

  function finish(message: string) {
    setDialog(null)
    showToast(message, 'success')
    reload()
  }

  const rows = (goals: GoalDto[], competitionList: CompetitionSummaryDto[]) => (
    <ul className="goals-list">
      {goals.map((goal) => (
        <GoalRow
          key={goal.id}
          goal={goal}
          competition={competitionList.find((item) => item.id === goal.competitionId)}
          today={today}
          onEdit={(edited) => setDialog({ mode: 'edit', goal: edited })}
        />
      ))}
    </ul>
  )

  return (
    <div className="goals-page">
      <h1>{texts.goals.title}</h1>
      <div className="goals-actions">
        <Button disabled={!result} onClick={() => setDialog({ mode: 'create' })}>
          {texts.goals.newGoal}
        </Button>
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
            {active.length === 0 ? <p className="goals-muted">{texts.goals.empty}</p> : rows(active, competitions)}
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
                {archived.length === 0 ? <p className="goals-muted">{texts.goals.noArchived}</p> : rows(archived, competitions)}
              </section>
            )}
          </>
        )}
      </div>

      <Dialog
        open={dialog !== null}
        title={dialog ? dialogTitles[dialog.mode] : ''}
        onClose={() => setDialog(null)}
        className="dialog-sheet goals-dialog"
      >
        {dialog?.mode === 'create' && (
          <GoalForm initialValues={{ ...newGoalValues(), startDate: today }} competitions={competitions} onSaved={finish} />
        )}
        {dialog?.mode === 'edit' && (
          <GoalForm
            key={dialog.goal.id}
            initialValues={toGoalValues(dialog.goal)}
            competitions={competitions}
            goalId={dialog.goal.id}
            onSaved={finish}
            onDelete={() => setDialog({ mode: 'delete', goal: dialog.goal })}
          />
        )}
        {dialog?.mode === 'delete' && (
          <DeleteGoalForm
            goal={dialog.goal}
            onCancel={() => setDialog({ mode: 'edit', goal: dialog.goal })}
            onDeleted={() => finish(texts.goals.goalDeleted)}
          />
        )}
      </Dialog>
    </div>
  )
}
