import { useEffect, useState } from 'react'
import { apiFetch, errorMessage } from '../../api/apiFetch'
import type { CompetitionAnalyticsDto, InsightsDto, OverviewDto, SparringDto } from '../../types'
import { filterQuery, overviewQuery, type DashboardQuery } from './periods'

// Results are stored with their path, so a response for an older period is never shown
interface PathResult<T> {
  path: string
  data: T | null
  error: string | null
}

function useAnalyticsData<T>(path: string) {
  const [result, setResult] = useState<PathResult<T> | null>(null)

  useEffect(() => {
    let ignore = false
    apiFetch<T>(path)
      .then((data) => {
        if (!ignore) {
          setResult({ path, data, error: null })
        }
      })
      .catch((caught: unknown) => {
        if (!ignore) {
          setResult({ path, data: null, error: errorMessage(caught) })
        }
      })
    return () => {
      ignore = true
    }
  }, [path])

  const current = result?.path === path ? result : null
  return { data: current?.data ?? null, error: current?.error ?? null }
}

export function useOverview(query: DashboardQuery) {
  return useAnalyticsData<OverviewDto>(`/analytics/overview${overviewQuery(query)}`)
}

export function useSparring(query: DashboardQuery) {
  return useAnalyticsData<SparringDto>(`/analytics/sparring${filterQuery(query)}`)
}

export function useCompetitionAnalytics(query: DashboardQuery) {
  return useAnalyticsData<CompetitionAnalyticsDto>(`/analytics/competitions${filterQuery(query)}`)
}

export function useInsights(query: DashboardQuery) {
  return useAnalyticsData<InsightsDto>(`/analytics/insights${filterQuery(query)}`)
}
