import { useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/useToast'
import { todayIso } from '../../lib/dates'
import { texts } from '../../texts'
import type { MeasurementDto } from '../../types'
import { DeleteMeasurementForm } from './DeleteMeasurementForm'
import { MeasurementChart } from './MeasurementChart'
import { MeasurementForm } from './MeasurementForm'
import { MeasurementList } from './MeasurementList'
import { newMeasurementValues, toMeasurementValues } from './measurements'
import { useMeasurements } from './useMeasurements'

// Delete replaces the edit form in the same dialog
type DialogState =
  | { mode: 'create' }
  | { mode: 'edit'; measurement: MeasurementDto }
  | { mode: 'delete'; measurement: MeasurementDto }
  | null

const dialogTitles = {
  create: texts.body.newMeasurementTitle,
  edit: texts.body.editMeasurementTitle,
  delete: texts.body.deleteMeasurementTitle,
}

export function BodyPage() {
  const [dialog, setDialog] = useState<DialogState>(null)
  const { measurements, error, reload } = useMeasurements()
  const showToast = useToast()

  function finish(message: string) {
    setDialog(null)
    showToast(message, 'success')
    reload()
  }

  return (
    <div className="measurements-page">
      <h1>{texts.body.title}</h1>
      <div className="measurements-actions">
        <Button disabled={!measurements} onClick={() => setDialog({ mode: 'create' })}>
          {texts.body.newMeasurement}
        </Button>
      </div>
      <div className="measurements-content">
        {error ? (
          <p className="measurements-error" role="alert">
            {error}
          </p>
        ) : !measurements ? (
          <div className="measurements-skeleton" role="status" aria-label={texts.common.loading} />
        ) : measurements.length === 0 ? (
          <p className="measurements-muted">{texts.body.empty}</p>
        ) : (
          <>
            <MeasurementChart measurements={measurements} />
            <MeasurementList measurements={measurements} onEdit={(measurement) => setDialog({ mode: 'edit', measurement })} />
          </>
        )}
      </div>

      <Dialog
        open={dialog !== null}
        title={dialog ? dialogTitles[dialog.mode] : ''}
        onClose={() => setDialog(null)}
        className="dialog-sheet"
      >
        {dialog?.mode === 'create' && (
          <MeasurementForm initialValues={newMeasurementValues(todayIso())} onSaved={() => finish(texts.body.measurementSaved)} />
        )}
        {dialog?.mode === 'edit' && (
          <MeasurementForm
            key={dialog.measurement.id}
            initialValues={toMeasurementValues(dialog.measurement)}
            measurementId={dialog.measurement.id}
            onSaved={() => finish(texts.body.measurementSaved)}
            onDelete={() => setDialog({ mode: 'delete', measurement: dialog.measurement })}
          />
        )}
        {dialog?.mode === 'delete' && (
          <DeleteMeasurementForm
            measurement={dialog.measurement}
            onCancel={() => setDialog({ mode: 'edit', measurement: dialog.measurement })}
            onDeleted={() => finish(texts.body.measurementDeleted)}
          />
        )}
      </Dialog>
    </div>
  )
}
