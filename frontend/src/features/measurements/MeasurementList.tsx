import { parseIsoDate } from '../../lib/dates'
import { texts } from '../../texts'
import type { MeasurementDto } from '../../types'
import { measures, measureText, newestFirst } from './measurements'

interface MeasurementListProps {
  measurements: MeasurementDto[]
  onEdit: (measurement: MeasurementDto) => void
}

// Four short columns fit a phone screen, so the table stays a table at every width
export function MeasurementList({ measurements, onEdit }: MeasurementListProps) {
  return (
    <table className="measurements-table">
      <thead>
        <tr>
          <th scope="col">{texts.body.date}</th>
          {measures.map((measure) => (
            <th key={measure} scope="col">
              {texts.body.measures[measure]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {newestFirst(measurements).map((measurement) => {
          const date = parseIsoDate(measurement.date)!
          return (
            <tr key={measurement.id}>
              <th scope="row" className="measurements-date">
                <button
                  type="button"
                  className="measurements-date-button"
                  aria-label={texts.body.editLabel(date)}
                  onClick={() => onEdit(measurement)}
                >
                  {texts.body.dateText(date)}
                </button>
              </th>
              {measures.map((measure) => (
                <td key={measure}>
                  {/* Screen readers say "Not recorded" instead of "dash" */}
                  {measurement[measure] === null ? (
                    <>
                      <span aria-hidden="true">{texts.body.noValue}</span>
                      <span className="visually-hidden">{texts.body.notRecorded}</span>
                    </>
                  ) : (
                    measureText(measurement, measure)
                  )}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
