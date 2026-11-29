import { useEffect, useId, useRef, useState, type SubmitEvent } from 'react'
import { ApiError, apiFetch, errorMessage } from '../../api/apiFetch'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { Select } from '../../components/Select'
import { useToast } from '../../components/useToast'
import { texts } from '../../texts'
import type { LookupItemDto, MaterialDto } from '../../types'
import { categoryOptions, readMaterialErrors, toMaterialRequest, type MaterialFieldErrors, type MaterialValues } from './materials'

interface MaterialFormProps {
  initialValues: MaterialValues
  categories: LookupItemDto[]
  // Material ID when editing
  materialId?: number
  onSaved: () => void
  // Enables Delete material when editing
  onDelete?: () => void
}

// The title and the link have no length cap in the input, so a long pasted link is shown with the server's error instead of being cut
export function MaterialForm({ initialValues, categories, materialId, onSaved, onDelete }: MaterialFormProps) {
  const [values, setValues] = useState(initialValues)
  const [fieldErrors, setFieldErrors] = useState<MaterialFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const notesId = useId()
  const showToast = useToast()

  // After a failed save, focus the first invalid field
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [fieldErrors])

  function change(patch: Partial<MaterialValues>) {
    setValues((current) => ({ ...current, ...patch }))
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setFieldErrors({})
    setFormError(null)
    setSaving(true)
    const request = toMaterialRequest(values)
    try {
      await apiFetch<MaterialDto>(materialId === undefined ? '/materials' : `/materials/${materialId}`, {
        method: materialId === undefined ? 'POST' : 'PUT',
        body: request,
      })
      onSaved()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 400) {
        const errors = readMaterialErrors(caught.errors, request)
        setFieldErrors(errors.fields)
        setFormError(errors.form)
      } else {
        showToast(errorMessage(caught), 'error')
      }
      setSaving(false)
    }
  }

  return (
    <form ref={formRef} className="materials-form" onSubmit={handleSubmit} noValidate>
      <Field
        label={texts.library.url}
        value={values.url}
        onChange={(url) => change({ url })}
        hint={texts.library.urlHint}
        error={fieldErrors.url}
        required
      />
      <Field
        label={texts.library.titleLabel}
        value={values.title}
        onChange={(title) => change({ title })}
        error={fieldErrors.title}
        required
      />
      <Select
        label={texts.library.categoryLabel}
        value={values.categoryId}
        options={categoryOptions(categories, texts.library.noCategory)}
        onChange={(categoryId) => change({ categoryId })}
        error={fieldErrors.categoryId}
      />
      <div className="field">
        <label htmlFor={notesId}>{texts.library.notes}</label>
        <textarea
          id={notesId}
          className="materials-notes"
          value={values.notes}
          onChange={(event) => change({ notes: event.target.value })}
          rows={3}
          aria-invalid={fieldErrors.notes ? true : undefined}
          aria-describedby={fieldErrors.notes ? `${notesId}-error` : undefined}
        />
        {fieldErrors.notes && (
          <p id={`${notesId}-error`} className="field-error">
            {fieldErrors.notes}
          </p>
        )}
      </div>

      {formError && (
        <p className="materials-error" role="alert">
          {formError}
        </p>
      )}
      <div className="materials-dialog-actions">
        {onDelete && (
          <Button variant="secondary" disabled={saving} onClick={onDelete}>
            {texts.library.deleteMaterial}
          </Button>
        )}
        <Button type="submit" loading={saving}>
          {texts.library.saveMaterial}
        </Button>
      </div>
    </form>
  )
}
