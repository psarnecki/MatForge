import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { ApiError, apiFetch, errorMessage } from '../../api/apiFetch'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { MeasurementDto } from '../../types'
import { measures, readMeasurementErrors, toMeasurementRequest, type MeasurementFieldErrors, type MeasurementValues } from './measurements'

interface MeasurementFormProps {
  initialValues: MeasurementValues
  // Measurement ID when editing
  measurementId?: number
  onSaved: () => void
  // Enables Delete measurement when editing
  onDelete?: () => void
}

export function MeasurementForm({ initialValues, measurementId, onSaved, onDelete }: MeasurementFormProps) {
  const [values, setValues] = useState(initialValues)
  const [fieldErrors, setFieldErrors] = useState<MeasurementFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const showToast = useToast()

  // After a failed save, focus the first invalid field
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [fieldErrors])

  function change(patch: Partial<MeasurementValues>) {
    setValues((current) => ({ ...current, ...patch }))
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setSaving(true)
    const request = toMeasurementRequest(values)
    try {
      await apiFetch<MeasurementDto>(measurementId === undefined ? '/measurements' : `/measurements/${measurementId}`, {
        method: measurementId === undefined ? 'POST' : 'PUT',
        body: request,
      })
      onSaved()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        const errors = readMeasurementErrors(caught.errors, request)
        setFieldErrors(errors.fields)
        setFormError(errors.form)
      } else if (caught instanceof ApiError && caught.status === 409) {
        // The date already has an entry
        setFieldErrors({ date: caught.detail ?? texts.errors.unexpected })
      } else {
        showToast(errorMessage(caught), 'error')
      }
      setSaving(false)
    }
  }

  return (
    <form ref={formRef} className="measurements-form" onSubmit={handleSubmit} noValidate>
      <Field
        label={texts.body.date}
        type="date"
        value={values.date}
        onChange={(date) => change({ date })}
        error={fieldErrors.date}
        required
      />
      <p className="measurements-muted">{texts.body.valuesHint}</p>
      {measures.map((measure) => (
        <Field
          key={measure}
          label={texts.body.labels[measure]}
          type="number"
          value={values[measure]}
          onChange={(value) => change({ [measure]: value })}
          error={fieldErrors[measure]}
        />
      ))}

      {formError && (
        <p className="measurements-error" role="alert">
          {formError}
        </p>
      )}
      <div className="measurements-dialog-actions">
        {onDelete && (
          <Button variant="secondary" disabled={saving} onClick={onDelete}>
            {texts.body.deleteMeasurement}
          </Button>
        )}
        <Button type="submit" loading={saving}>
          {texts.body.saveMeasurement}
        </Button>
      </div>
    </form>
  )
}
