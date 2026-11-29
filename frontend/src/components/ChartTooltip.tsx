// Shared chart tooltip body, styled with the app tokens instead of Recharts defaults
export function ChartTooltip({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{title}</p>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}
