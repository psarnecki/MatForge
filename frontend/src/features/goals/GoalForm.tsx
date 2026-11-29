import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { ApiError, apiFetch, errorMessage } from '../../api/apiFetch'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { Select } from '../../components/Select'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { CompetitionSummaryDto, GoalDto, GoalType } from '../../types'
import { competitionOptions, goalFields, goalTypes, readGoalErrors, toGoalRequest, type GoalFieldErrors, type GoalValues } from './goals'

interface GoalFormProps {
  initialValues: GoalValues
  competitions: CompetitionSummaryDto[]
  // Goal ID when editing
  goalId?: number
  // Called with the toast text after a successful save
  onSaved: (message: string) => void
  // Enables Delete goal when editing
  onDelete?: () => void
}

const descriptionMaxLength = 1000

export function GoalForm({ initialValues, competitions, goalId, onSaved, onDelete }: GoalFormProps) {
  const [values, setValues] = useState(initialValues)
  const [fieldErrors, setFieldErrors] = useState<GoalFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  // The button that started the save shows the loading state
  const [saving, setSaving] = useState<'save' | 'archive' | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const progressId = useId()
  const descriptionId = useId()
  const showToast = useToast()
  const fields = goalFields(values.type)
  const isManual = values.type === 'Manual'
  const isPrep = values.type === 'CompetitionPrep'

  // After a failed save, focus the first invalid field
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [fieldErrors])

  function change(patch: Partial<GoalValues>) {
    setValues((current) => ({ ...current, ...patch }))
  }

  async function save(isArchived: boolean, button: 'save' | 'archive') {
    setFieldErrors({})
    setFormError(null)
    setSaving(button)
    const request = toGoalRequest({ ...values, isArchived })
    try {
      await apiFetch<GoalDto>(goalId === undefined ? '/goals' : `/goals/${goalId}`, {
        method: goalId === undefined ? 'POST' : 'PUT',
        body: request,
      })
      onSaved(button === 'save' ? texts.goals.goalSaved : isArchived ? texts.goals.goalArchived : texts.goals.goalRestored)
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        const errors = readGoalErrors(caught.errors, request)
        setFieldErrors(errors.fields)
        setFormError(errors.form)
      } else {
        showToast(errorMessage(caught), 'error')
      }
      setSaving(null)
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void save(values.isArchived, 'save')
  }

  const startField = (
    <Field
      label={isManual ? texts.goals.startDateOptional : texts.goals.startDate}
      type="date"
      value={values.startDate}
      onChange={(startDate) => change({ startDate })}
      error={fieldErrors.startDate}
    />
  )

  return (
    <form ref={formRef} className="goals-form" onSubmit={handleSubmit} noValidate>
      <Select
        label={texts.goals.type}
        value={values.type}
        options={goalTypes.map((type) => ({ value: type, label: texts.goals.types[type] }))}
        onChange={(type) => change({ type: type as GoalType })}
        error={fieldErrors.type}
      />
      <Field
        label={texts.goals.titleLabel}
        value={values.title}
        onChange={(title) => change({ title })}
        error={fieldErrors.title}
        required
        maxLength={150}
      />
      {fields.competitionId && (
        <div className="goals-field">
          <Select
            label={texts.goals.competition}
            value={values.competitionId}
            options={[{ value: '', label: texts.goals.chooseCompetition }, ...competitionOptions(competitions)]}
            onChange={(competitionId) => change({ competitionId })}
            error={fieldErrors.competitionId}
          />
          <p className="field-hint">{competitions.length === 0 ? texts.goals.noCompetitions : texts.goals.competitionHint}</p>
        </div>
      )}
      {/* Every type has a start date, a prep goal ends on its competition day */}
      {fields.endDate ? (
        <div className="goals-dates">
          {startField}
          <Field
            label={isManual ? texts.goals.endDateOptional : texts.goals.endDate}
            type="date"
            value={values.endDate}
            onChange={(endDate) => change({ endDate })}
            error={fieldErrors.endDate}
          />
        </div>
      ) : (
        startField
      )}
      {fields.targetValue && (
        <Field
          label={isPrep ? texts.goals.targetOptional : texts.goals.target}
          type="number"
          value={values.targetValue}
          onChange={(targetValue) => change({ targetValue })}
          hint={texts.goals.targetHints[values.type]}
          error={fieldErrors.targetValue}
        />
      )}
      {fields.manualProgressPercent && (
        <div className="field">
          <label htmlFor={progressId}>
            {texts.goals.progress} <output htmlFor={progressId}>{texts.goals.percent(values.manualProgressPercent)}</output>
          </label>
          <input
            id={progressId}
            className="goals-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={values.manualProgressPercent}
            onChange={(event) => change({ manualProgressPercent: Number(event.target.value) })}
            aria-valuetext={texts.goals.percent(values.manualProgressPercent)}
            aria-invalid={fieldErrors.manualProgressPercent ? true : undefined}
          />
          {fieldErrors.manualProgressPercent && <p className="field-error">{fieldErrors.manualProgressPercent}</p>}
        </div>
      )}
      <div className="field">
        <label htmlFor={descriptionId}>{texts.goals.description}</label>
        <textarea
          id={descriptionId}
          className="goals-description"
          value={values.description}
          onChange={(event) => change({ description: event.target.value })}
          maxLength={descriptionMaxLength}
          rows={3}
          aria-invalid={fieldErrors.description ? true : undefined}
          aria-describedby={fieldErrors.description ? `${descriptionId}-error` : undefined}
        />
        {fieldErrors.description && (
          <p id={`${descriptionId}-error`} className="field-error">
            {fieldErrors.description}
          </p>
        )}
      </div>

      {formError && (
        <p className="goals-error" role="alert">
          {formError}
        </p>
      )}
      <div className="goals-dialog-actions">
        {onDelete && (
          <Button variant="secondary" disabled={saving !== null} onClick={onDelete}>
            {texts.goals.deleteGoal}
          </Button>
        )}
        {goalId !== undefined && (
          <Button
            variant="secondary"
            loading={saving === 'archive'}
            disabled={saving === 'save'}
            onClick={() => void save(!values.isArchived, 'archive')}
          >
            {values.isArchived ? texts.goals.restoreGoal : texts.goals.archiveGoal}
          </Button>
        )}
        <Button type="submit" loading={saving === 'save'} disabled={saving === 'archive'}>
          {texts.goals.saveGoal}
        </Button>
      </div>
    </form>
  )
}
