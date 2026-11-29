import { texts } from '../../texts'
import { MeasurementChart } from './MeasurementChart'
import { MeasurementList } from './MeasurementList'
import { useMeasurements } from './useMeasurements'

export function BodyPage() {
  const { measurements, error } = useMeasurements()

  return (
    <div className="measurements-page">
      <h1>{texts.body.title}</h1>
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
            <MeasurementList measurements={measurements} />
          </>
        )}
      </div>
    </div>
  )
}
