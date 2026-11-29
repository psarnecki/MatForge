import { useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartTooltip } from '../../components/ChartTooltip'
import { SegmentedControl } from '../../components/SegmentedControl'
import { parseIsoDate } from '../../lib/dates'
import { texts } from '../../texts'
import type { MeasurementDto } from '../../types'
import { chartAxis, chartPoints, measures, valueAxis, type Measure, type MeasurementChartPoint } from './measurements'

const axisTick = { fill: 'var(--text-muted)', fontSize: 12 }

export function MeasurementChart({ measurements }: { measurements: MeasurementDto[] }) {
  const [measure, setMeasure] = useState<Measure>('weightKg')
  const points = chartPoints(measurements, measure)

  return (
    <section className="measurements-chart-section">
      <SegmentedControl
        label={texts.body.measure}
        hideLabel
        options={measures.map((value) => ({ value, label: texts.body.measures[value] }))}
        value={measure}
        onChange={setMeasure}
      />
      {points.length === 0 ? (
        <p className="measurements-muted">{texts.body.noValues[measure]}</p>
      ) : (
        <Chart points={points} measure={measure} />
      )}
    </section>
  )
}

function Chart({ points, measure }: { points: MeasurementChartPoint[]; measure: Measure }) {
  const axis = chartAxis(points)
  const values = valueAxis(points.map((point) => point.value))

  return (
    <div className="measurements-chart">
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="time"
            type="number"
            scale="time"
            domain={axis.domain}
            ticks={axis.ticks}
            tickFormatter={(time: number) => texts.dashboard.monthYear(new Date(time))}
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: 'var(--line)' }}
            minTickGap={16}
          />
          <YAxis
            domain={values.domain}
            ticks={values.ticks}
            tickFormatter={(value: number) => value.toFixed(values.decimals)}
            width={48}
            tick={axisTick}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ stroke: 'var(--line)' }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as MeasurementChartPoint | undefined
              return active && point ? (
                <ChartTooltip title={texts.body.dateText(parseIsoDate(point.date)!)} lines={[texts.body.values[measure](point.value)]} />
              ) : null
            }}
          />
          {/* Dots keep a single point visible */}
          <Line
            dataKey="value"
            stroke="var(--brand)"
            strokeWidth={2}
            dot={{ r: 3, fill: 'var(--brand)', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: 'var(--brand)', strokeWidth: 0 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
