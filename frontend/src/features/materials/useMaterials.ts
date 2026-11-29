import { useCallback, useEffect, useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import type { MaterialDto, MaterialStatus } from '../../types'
import { materialsPath } from './materials'

// Keeps the last list on screen while a reload runs, so the page does not flicker after a filter or status change
export function useMaterials(status: MaterialStatus | null, categoryId: number | null) {
  const [materials, setMaterials] = useState<MaterialDto[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false
    apiFetch<MaterialDto[]>(materialsPath(status, categoryId))
      .then((loaded) => {
        if (!ignore) {
          setMaterials(loaded)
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
  }, [status, categoryId, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  return { materials, error, reload }
}
