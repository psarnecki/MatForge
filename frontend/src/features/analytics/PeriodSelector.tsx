import { SegmentedControl } from '../../components/SegmentedControl'
import { texts } from '../../texts'
import type { PeriodDto } from '../../types'
import { CustomRangeForm } from './CustomRangeForm'
import { defaultPeriod, periodPresets, presetRange, type DashboardQuery, type PeriodKey } from './periods'

interface PeriodSelectorProps {
  query: DashboardQuery
  today: string
  // Period resolved by the server, which provides the dates for All time
  resolved: PeriodDto | null
  onChange: (query: DashboardQuery) => void
}

export function PeriodSelector({ query, today, resolved, onChange }: PeriodSelectorProps) {
  const options = [...periodPresets, 'custom' as const].map((key) => ({ value: key, label: texts.dashboard.periods[key] }))

  function choose(period: PeriodKey) {
    if (period !== 'custom') {
      onChange({ ...query, period, ...presetRange(period, today) })
      return
    }
    // Custom starts from the range on screen, so choosing it changes nothing until Apply
    const start = query.from && query.to ? query : (resolved ?? presetRange(defaultPeriod, today))
    onChange({ ...query, period, from: start.from, to: start.to })
  }

  return (
    <div className="analytics-period">
      <SegmentedControl label={texts.dashboard.period} hideLabel options={options} value={query.period} onChange={choose} />
      {query.period === 'custom' && query.from && query.to && (
        <CustomRangeForm
          // A new range from the URL resets the fields
          key={`${query.from}/${query.to}`}
          from={query.from}
          to={query.to}
          today={today}
          onApply={(from, to) => onChange({ ...query, from, to })}
        />
      )}
    </div>
  )
}
