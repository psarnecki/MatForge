import { texts } from '../../texts'
import type { OverviewDto } from '../../types'
import { BarList } from './BarList'
import { toBarRows } from './chartData'
import { OverviewTotals } from './OverviewTotals'
import { WeeklyChart } from './WeeklyChart'

export function OverviewSection({ overview, filtered }: { overview: OverviewDto; filtered: boolean }) {
  return (
    <section className="analytics-section" aria-labelledby="analytics-overview">
      <h2 id="analytics-overview">{texts.dashboard.overview}</h2>
      {filtered && <p className="analytics-filter-note">{texts.dashboard.overviewUnfiltered}</p>}
      <OverviewTotals overview={overview} />
      <h3 className="analytics-subheading">{texts.dashboard.sessionsByWeek}</h3>
      <WeeklyChart weekly={overview.weekly} />
      {overview.byDiscipline.length === 0 ? (
        <p className="analytics-note">{texts.dashboard.noGrappling}</p>
      ) : (
        <>
          <p className="analytics-note">{texts.dashboard.grapplingOnly}</p>
          <div className="analytics-columns">
            <BarList title={texts.dashboard.byDiscipline} rows={toBarRows(overview.byDiscipline)} />
            <BarList title={texts.dashboard.byFormat} rows={toBarRows(overview.byFormat)} />
            <BarList title={texts.dashboard.byClub} rows={toBarRows(overview.byClub)} />
            <BarList title={texts.dashboard.byCharacter} rows={toBarRows(overview.byCharacter)} />
          </div>
        </>
      )}
    </section>
  )
}
