import { useCallback, useEffect, useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import type { MeasurementDto } from '../../types'

// All entries, oldest first, with the previously loaded list kept on screen during reloads
export function useMeasurements() {
  const [measurements, setMeasurements] = useState<MeasurementDto[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false
    apiFetch<MeasurementDto[]>('/measurements')
      .then((loaded) => {
        if (!ignore) {
          setMeasurements(loaded)
          setError(null)
        }
      })
      .catch((caught: unknown) => {
        if (!ignore) {
          setError(errorMessage(caught))
        }
      })
    return () => {
      ignore = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  return { measurements, error, reload }
}
