import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip } from '../../components/ChartTooltip'
import { parseIsoDate } from '../../lib/dates'
import { texts } from '../../texts'
import type { WeekDto } from '../../types'
import { dateTickLabel, weeklyAxis } from './chartData'

const axisTick = { fill: 'var(--text-muted)', fontSize: 12 }

export function WeeklyChart({ weekly }: { weekly: WeekDto[] }) {
  const axis = weeklyAxis(weekly)

  return (
    <div className="analytics-chart">
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={weekly} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="weekStart"
            ticks={axis.ticks}
            tickFormatter={(start: string) => dateTickLabel(start, axis.mode)}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
            minTickGap={16}
          />
          <YAxis allowDecimals={false} width={32} tick={axisTick} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: 'var(--line)' }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const week = payload?.[0]?.payload as WeekDto | undefined
              return active && week ? (
                <ChartTooltip
                  title={texts.dashboard.weekOf(parseIsoDate(week.weekStart)!)}
                  lines={[texts.dashboard.weekSessions(week.count, week.minutes)]}
                />
              ) : null
            }}
          />
          <Bar dataKey="count" fill="var(--brand)" radius={[2, 2, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
