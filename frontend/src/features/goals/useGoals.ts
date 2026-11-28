import { useCallback, useEffect, useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import type { CompetitionSummaryDto, GoalDto } from '../../types'

interface GoalsResult {
  // Whether the goals were loaded with the archived ones
  includeArchived: boolean
  goals: GoalDto[]
  // Names and dates for prep goals, also offered in the goal form
  competitions: CompetitionSummaryDto[]
}

// Keeps the last list on screen while a reload runs, so the page does not flicker after a change
export function useGoals(includeArchived: boolean) {
  const [result, setResult] = useState<GoalsResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let ignore = false
    Promise.all([
      apiFetch<GoalDto[]>(`/goals?includeArchived=${includeArchived}`),
      apiFetch<CompetitionSummaryDto[]>('/competitions'),
    ])
      .then(([goals, competitions]) => {
        if (!ignore) {
          setResult({ includeArchived, goals, competitions })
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
  }, [includeArchived, version])

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  return { result, error, reload }
}
