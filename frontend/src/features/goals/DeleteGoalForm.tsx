import { useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import { Button } from '../../components/Button'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { GoalDto } from '../../types'

interface DeleteGoalFormProps {
  goal: GoalDto
  onCancel: () => void
  onDeleted: () => void
}

export function DeleteGoalForm({ goal, onCancel, onDeleted }: DeleteGoalFormProps) {
  const [deleting, setDeleting] = useState(false)
  const showToast = useToast()

  async function handleDelete() {
    setDeleting(true)
    try {
      await apiFetch(`/goals/${goal.id}`, { method: 'DELETE' })
      onDeleted()
    } catch (caught) {
      showToast(errorMessage(caught), 'error')
      setDeleting(false)
    }
  }

  return (
    <div className="goals-form">
      <p>{texts.goals.deleteGoalQuestion(goal.title)}</p>
      <div className="goals-dialog-actions">
        <Button variant="secondary" onClick={onCancel}>
          {texts.common.cancel}
        </Button>
        <Button loading={deleting} onClick={handleDelete}>
          {texts.goals.deleteGoal}
        </Button>
      </div>
    </div>
  )
}
