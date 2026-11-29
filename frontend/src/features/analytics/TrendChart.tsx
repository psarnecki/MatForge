import { Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip } from '../../components/ChartTooltip'
import { parseIsoDate } from '../../lib/dates'
import { texts } from '../../texts'
import type { TrendDto } from '../../types'
import { dateTickLabel, trendAxis, trendChartData, type TrendChartPoint } from './chartData'

const axisTick = { fill: 'var(--text-muted)', fontSize: 12 }

export function TrendChart({ trend }: { trend: TrendDto }) {
  const axis = trendAxis(trend)

  function tooltipTitle(start: string) {
    const date = parseIsoDate(start)!
    return trend.bucket === 'Week' ? texts.dashboard.weekOf(date) : texts.dashboard.monthOf(date)
  }

  return (
    <div className="analytics-chart">
      <ResponsiveContainer width="100%" height={160}>
        <LineChart data={trendChartData(trend.points)} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="start"
            ticks={axis.ticks}
            tickFormatter={(start: string) => dateTickLabel(start, axis.mode)}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
            minTickGap={16}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickFormatter={(value: number) => `${value}%`}
            width={40}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <ReferenceLine y={50} stroke="var(--line)" strokeDasharray="4 4" />
          <Tooltip
            cursor={{ stroke: 'var(--line)' }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TrendChartPoint | undefined
              if (!active || !point) {
                return null
              }
              const lines =
                point.winRatePercent === null
                  ? [texts.dashboard.noRoundsInBucket]
                  : [
                      texts.dashboard.winRatePercent(point.winRatePercent / 100),
                      texts.sessions.roundsSummary(point.wins, point.losses, point.draws),
                    ]
              return <ChartTooltip title={tooltipTitle(point.start)} lines={lines} />
            }}
          />
          {/* Without connectNulls a bucket without rounds leaves a gap, and the dots keep single points visible */}
          <Line
            dataKey="winRatePercent"
            stroke="var(--brand)"
            strokeWidth={2}
            dot={{ r: 3, fill: 'var(--brand)', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: 'var(--brand)', strokeWidth: 0 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
