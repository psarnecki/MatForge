// Shared chart tooltip body, styled with the app tokens instead of Recharts defaults
export function ChartTooltip({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="analytics-tooltip">
      <p className="analytics-tooltip-title">{title}</p>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}
