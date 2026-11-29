import { useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import { Button } from '../../components/Button'
import { useToast } from '../../components/useToast'
import { parseIsoDate } from '../../lib/dates'
import { texts } from '../../texts'
import type { MeasurementDto } from '../../types'

interface DeleteMeasurementFormProps {
  measurement: MeasurementDto
  onCancel: () => void
  onDeleted: () => void
}

export function DeleteMeasurementForm({ measurement, onCancel, onDeleted }: DeleteMeasurementFormProps) {
  const [deleting, setDeleting] = useState(false)
  const showToast = useToast()

  async function handleDelete() {
    setDeleting(true)
    try {
      await apiFetch(`/measurements/${measurement.id}`, { method: 'DELETE' })
      onDeleted()
    } catch (caught) {
      showToast(errorMessage(caught), 'error')
      setDeleting(false)
    }
  }

  return (
    <div className="measurements-form">
      <p>{texts.body.deleteMeasurementQuestion(parseIsoDate(measurement.date)!)}</p>
      <div className="measurements-dialog-actions">
        <Button variant="secondary" onClick={onCancel}>
          {texts.common.cancel}
        </Button>
        <Button loading={deleting} onClick={handleDelete}>
          {texts.body.deleteMeasurement}
        </Button>
      </div>
    </div>
  )
}
